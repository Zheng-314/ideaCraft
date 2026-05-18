import { prisma } from '@/lib/db';

interface TrackEvent {
  name: string;
  props?: Record<string, unknown>;
  userId?: string | null;
  sessionId?: string | null;
}

const buffer: TrackEvent[] = [];
const MAX_BUFFER = 20;
const FLUSH_INTERVAL_MS = 10_000;

let flushTimer: ReturnType<typeof setInterval> | null = null;
let flushing = false;

function ensureTimer() {
  if (!flushTimer) {
    flushTimer = setInterval(() => { flushBuffer().catch(() => {}); }, FLUSH_INTERVAL_MS);
  }
}

async function flushBuffer() {
  if (flushing || buffer.length === 0) return;
  flushing = true;
  const batch = buffer.splice(0, buffer.length);
  try {
    await prisma.event.createMany({
      data: batch.map(e => ({
        name: e.name,
        props: (e.props ?? {}) as any,
        userId: e.userId ?? null,
        sessionId: e.sessionId ?? null,
      })),
    });
  } catch (err) {
    console.error('[analytics] flush failed:', err);
    buffer.push(...batch);
  } finally {
    flushing = false;
  }
}

export function track(event: TrackEvent) {
  buffer.push(event);
  ensureTimer();
  if (buffer.length >= MAX_BUFFER) {
    flushBuffer().catch(() => {});
  }
}

export async function flush() {
  await flushBuffer();
}
