// app/api/analyze/stream/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';
import { DOC_PROMPTS, SYSTEM_PROMPT } from '@/lib/deepseek/prompts';

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';

function extractDelta(data: string) {
  try {
    return JSON.parse(data).choices?.[0]?.delta?.content || '';
  } catch {
    return '';
  }
}

export async function POST(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) return new Response('Unauthorized', { status: 401 });

  const { ideaId, docType } = await request.json();
  if (!ideaId || !docType) return new Response('Bad Request', { status: 400 });

  const idea = await prisma.idea.findFirst({ where: { id: ideaId, userId } });
  if (!idea) return new Response('Not found', { status: 404 });

  const prompt = DOC_PROMPTS[docType];
  if (!prompt) return new Response('Unknown doc type', { status: 400 });

  // Set document to generating
  await prisma.document.upsert({
    where: { ideaId_docType: { ideaId, docType } },
    update: { status: 'generating', content: null, errorMsg: null },
    create: { ideaId, docType, status: 'generating' },
  });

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
        const deepseekRes = await fetch(DEEPSEEK_API_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
          },
          body: JSON.stringify({
            model: 'deepseek-chat',
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              { role: 'user', content: `${prompt}\n\nProduct idea:\n${idea.content.slice(0, 2000)}` },
            ],
            stream: true,
            max_tokens: 3000,
          }),
        });

        if (!deepseekRes.ok) {
          const errBody = await deepseekRes.text().catch(() => '');
          throw new Error(`DeepSeek ${deepseekRes.status}: ${errBody.slice(0, 120)}`);
        }

        const reader = deepseekRes.body?.getReader();
        if (!reader) throw new Error('DeepSeek response body is empty');

        const decoder = new TextDecoder();

        while (true) {
          const { done, value } = await reader.read();
          sseBuffer += decoder.decode(value || new Uint8Array(), { stream: !done });

          const lines = sseBuffer.split('\n');
          sseBuffer = lines.pop() ?? '';

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const data = line.slice(6).trim();
            if (data === '[DONE]') continue;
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
