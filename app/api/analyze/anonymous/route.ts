import { NextRequest } from 'next/server';
import { DOC_PROMPTS, SYSTEM_PROMPT } from '@/lib/deepseek/prompts';
import { track } from '@/lib/analytics/track';
import { rateLimit, getClientIp } from '@/lib/utils/rate-limit';

// 匿名用户限流：每 IP 每小时最多 3 次分析（与免费用户配额一致）
const ANON_RATE_LIMIT = 3;
const ANON_RATE_WINDOW_MS = 60 * 60 * 1000; // 1 小时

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
      console.warn(`[anonymous] DeepSeek retry ${attempt + 1}/${MAX_RETRIES} after ${delay}ms. Reason: ${(err as Error).message}`);
      await new Promise(r => setTimeout(r, delay));
      return callDeepSeek(messages, attempt + 1);
    }

    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export const maxDuration = 300;

export async function POST(request: NextRequest) {
  const { idea, docType } = await request.json();
  if (!idea || typeof idea !== 'string' || !idea.trim()) {
    return new Response('Bad Request: idea is required', { status: 400 });
  }
  if (!docType || typeof docType !== 'string') {
    return new Response('Bad Request: docType is required', { status: 400 });
  }

  // 匿名用户 IP 限流，防止滥用
  const ip = getClientIp(request);
  const rl = rateLimit(`anon:${ip}`, ANON_RATE_LIMIT, ANON_RATE_WINDOW_MS);
  if (!rl.allowed) {
    return new Response(
      JSON.stringify({ error: 'rate_limit', message: '免费分析次数已用完，请登录或购买次数包' }),
      { status: 429, headers: { 'Content-Type': 'application/json' } },
    );
  }

  track({ name: 'anonymous_analyze', props: { docType } });

  const prompt = DOC_PROMPTS[docType];
  if (!prompt) {
    return new Response('Unknown doc type', { status: 400 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let sseBuffer = '';

      try {
        const deepseekRes = await callDeepSeek([
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: `${prompt}\n\nProduct idea:\n${idea.trim()}` },
        ]);

        const reader = deepseekRes.body?.getReader();
        if (!reader) {
          throw new Error('DeepSeek response body is empty');
        }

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

            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta })}\n\n`));
          }

          if (done) break;
        }

        if (sseBuffer.startsWith('data: ')) {
          const data = sseBuffer.slice(6).trim();
          if (data && data !== '[DONE]') {
            const delta = extractDelta(data);
            if (delta) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta })}\n\n`));
            }
          }
        }

        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        console.error(`[anonymous stream] ${docType} failed: ${msg}`);
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: msg })}\n\n`));
      } finally {
        controller.close();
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
