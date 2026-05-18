'use client';

import { useEffect, useCallback, useRef } from 'react';

interface ClientEvent {
  name: string;
  props?: Record<string, unknown>;
}

function getSessionId(): string {
  if (typeof window === 'undefined') return '';
  let sid = sessionStorage.getItem('_analytics_sid');
  if (!sid) {
    sid = Math.random().toString(36).slice(2, 10);
    sessionStorage.setItem('_analytics_sid', sid);
  }
  return sid;
}

const buffer: ClientEvent[] = [];
const FLUSH_INTERVAL_MS = 5_000;
let timer: ReturnType<typeof setInterval> | null = null;

function flush() {
  if (buffer.length === 0) return;
  const batch = buffer.splice(0, buffer.length);
  const payload = JSON.stringify({ events: batch, sessionId: getSessionId() });

  const sent = typeof navigator !== 'undefined' && navigator.sendBeacon?.('/api/analytics/track', payload);
  if (!sent) {
    fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  }
}

function ensureTimer() {
  if (!timer) {
    timer = setInterval(flush, FLUSH_INTERVAL_MS);
  }
}

export function useTrack() {
  const track = useCallback((name: string, props?: Record<string, unknown>) => {
    buffer.push({ name, props });
    ensureTimer();
    if (buffer.length >= 10) flush();
  }, []);

  useEffect(() => {
    const handler = () => flush();
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  return track;
}
