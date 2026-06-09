// app/api/analyze/stream/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';
import { DOC_PROMPTS, SYSTEM_PROMPT } from '@/lib/deepseek/prompts';
import { track } from '@/lib/analytics/track';
import { checkAndConsumeQuota } from '@/lib/utils/quota';

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';
const MAX_RETRIES = 3;
const RETRY_DELAYS = [2000, 5000, 10000]; // 2s, 5s, 10s
const API_TIMEOUT_MS = 120000; // 2 minutes

function extractDelta(data: string) {
  try {
    return JSON.parse(data).choices?.[0]?.delta?.content || '';
  } catch {
    return '';
  }
}

async function callDeepSeek(messages: Array<{ role: string; content: string }>, attempt = 0): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const res = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages,
        stream: true,
        max_tokens: 3000,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      const err = new Error(`DeepSeek ${res.status}: ${errBody.slice(0, 200)}`);
      (err as any).status = res.status;
      throw err;
    }

    return res;
  } catch (err) {
    clearTimeout(timeout);
    const status = (err as any).status;
    const isRetryable = !status || status >= 500 || status === 429 || (err as Error).name === 'AbortError';

    if (isRetryable && attempt < MAX_RETRIES) {
      const delay = RETRY_DELAYS[attempt];
      console.warn(`[stream] DeepSeek retry ${attempt + 1}/${MAX_RETRIES} after ${delay}ms. Reason: ${(err as Error).message}`);
      await new Promise(r => setTimeout(r, delay));
      return callDeepSeek(messages, attempt + 1);
    }

    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

// Vercel serverless function needs longer timeout for AI streaming
export const maxDuration = 300;

export async function POST(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) return new Response('Unauthorized', { status: 401 });

  const { ideaId, docType } = await request.json();
  if (!ideaId || !docType) return new Response('Bad Request', { status: 400 });

  const idea = await prisma.idea.findFirst({ where: { id: ideaId, userId } });
  if (!idea) return new Response('Not found', { status: 404 });

  const prompt = DOC_PROMPTS[docType];
  if (!prompt) return new Response('Unknown doc type', { status: 400 });

  // Overview 总是允许，其他文档需要配额（防止绕过前端直接调 API）
  // 使用 checkAndConsumeQuota 原子性检查+扣减，防止并发双花
  if (docType !== 'overview') {
    const quota = await checkAndConsumeQuota(userId);
    if (!quota.allowed) {
      return new Response(
        JSON.stringify({ error: 'paywall', message: '升级后可查看完整报告' }),
        { status: 402, headers: { 'Content-Type': 'application/json' } },
      );
    }
  }

  // Set document to generating
  await prisma.document.upsert({
    where: { ideaId_docType: { ideaId, docType } },
    update: { status: 'generating', content: null, errorMsg: null },
    create: { ideaId, docType, status: 'generating' },
  });

  track({ name: 'analyze_start', props: { ideaId, docType }, userId });

  const encoder = new TextEncoder();
  let clientDisconnected = false;

  const stream = new ReadableStream({
    async start(controller) {
      let fullContent = '';
      let sseBuffer = '';

      function safeEnqueue(data: string) {
        if (clientDisconnected) return;
        try {
          controller.enqueue(encoder.encode(data));
        } catch {
          clientDisconnected = true;
        }
      }

      try {
        const deepseekRes = await callDeepSeek([
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: `${prompt}\n\nProduct idea:\n${idea.content.slice(0, 2000)}` },
        ]);

        const reader = deepseekRes.body?.getReader();
        if (!reader) throw new Error('DeepSeek response body is empty');

        const decoder = new TextDecoder();
        let tokensIn = 0, tokensOut = 0;

        while (true) {
          const { done, value } = await reader.read();
          sseBuffer += decoder.decode(value || new Uint8Array(), { stream: !done });

          const lines = sseBuffer.split('\n');
          sseBuffer = lines.pop() ?? '';

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const data = line.slice(6).trim();
            if (data === '[DONE]') continue;

            // Capture usage from final chunk
            try {
              const parsed = JSON.parse(data);
              if (parsed.usage) {
                tokensIn = parsed.usage.prompt_tokens ?? 0;
                tokensOut = parsed.usage.completion_tokens ?? 0;
              }
            } catch {}

            const delta = extractDelta(data);
            if (!delta) continue;
            fullContent += delta;
            safeEnqueue(`data: ${JSON.stringify({ delta })}\n\n`);
          }

          if (done) break;
        }

        // Save final content
        await prisma.document.update({
          where: { ideaId_docType: { ideaId, docType } },
          data: { content: fullContent, status: 'done' },
        });

        // Track completion with token usage
        track({ name: 'analyze_done', props: { ideaId, docType, tokensIn, tokensOut }, userId });

        // Check if all docs done
        const allDocs = await prisma.document.findMany({
          where: { ideaId },
          select: { status: true },
        });
        const allDone = allDocs.length > 0 && allDocs.every(d => d.status === 'done');
        if (allDone) {
          await prisma.idea.update({
            where: { id: ideaId },
            data: { status: 'complete' },
          });
        }

        safeEnqueue('data: [DONE]\n\n');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        console.error(`[stream] ${docType} failed for idea ${ideaId}: ${msg}`);
        track({ name: 'analyze_error', props: { ideaId, docType, error: msg }, userId });

        if (clientDisconnected) {
          if (fullContent) {
            await prisma.document.update({
              where: { ideaId_docType: { ideaId, docType } },
              data: { content: fullContent, status: 'done' },
            });
          }
        } else {
          console.error(`[stream] ${docType} error:`, msg);
          await prisma.document.update({
            where: { ideaId_docType: { ideaId, docType } },
            data: { status: 'error', errorMsg: msg },
          });
          safeEnqueue(`data: ${JSON.stringify({ error: msg })}\n\n`);
        }
      } finally {
        try { controller.close(); } catch {}
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
