'use client';

import { useCallback, useRef } from 'react';
import { useWorkspaceStore } from '@/store/workspace';

export function useDocStream() {
  const { setDocGenerating, setDocDone, setDocError, setProgress } = useWorkspaceStore();
  const doneCount = useRef(0);

  const streamOnce = useCallback(async (ideaId: string, docType: string): Promise<{ ok: boolean; content: string }> => {
    const isAnonymous = ideaId.startsWith('anon_');
    const storedIdea = isAnonymous ? sessionStorage.getItem(`anon_idea_${ideaId}`) : null;

    const endpoint = isAnonymous ? '/api/analyze/anonymous' : '/api/analyze/stream';
    const body = isAnonymous
      ? { idea: storedIdea, docType }
      : { ideaId, docType };

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok || !response.body) {
      return { ok: false, content: `HTTP ${response.status}` };
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullContent = '';
    let sseBuffer = '';

    while (true) {
      const { done, value } = await reader.read();
      sseBuffer += decoder.decode(value || new Uint8Array(), { stream: !done });

      const lines = sseBuffer.split('\n');
      sseBuffer = lines.pop() ?? '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;

        const data = line.slice(6).trim();
        if (data === '[DONE]') break;

        try {
          const parsed = JSON.parse(data);
          if (parsed.error) return { ok: false, content: parsed.error };
          if (parsed.delta) fullContent += parsed.delta;
        } catch (e) { console.error('SSE parse error:', e); }
      }

      if (done) break;
    }

    if (sseBuffer.startsWith('data: ')) {
      const data = sseBuffer.slice(6).trim();
      if (data && data !== '[DONE]') {
        try {
          const parsed = JSON.parse(data);
          if (parsed.error) return { ok: false, content: parsed.error };
          if (parsed.delta) fullContent += parsed.delta;
        } catch (e) { console.error('SSE parse error:', e); }
      }
    }

    return { ok: true, content: fullContent };
  }, []);

  const streamDoc = useCallback(
    async (ideaId: string, docType: string, _docIndex: number, totalDocs: number) => {
      setDocGenerating(docType);

      let result = await streamOnce(ideaId, docType);

      // Auto-retry once after 3 seconds on failure
      if (!result.ok) {
        await new Promise(r => setTimeout(r, 3000));
        result = await streamOnce(ideaId, docType);
      }

      if (!result.ok) {
        setDocError(docType, result.content);
      } else {
        setDocDone(docType, result.content);
      }

      doneCount.current += 1;
      setProgress(Math.round((doneCount.current / totalDocs) * 100));
    },
    [streamOnce, setDocGenerating, setDocDone, setDocError, setProgress]
  );

  return { streamDoc };
}
