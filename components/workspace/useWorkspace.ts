'use client';

import { useEffect, useRef } from 'react';
import { useWorkspaceStore } from '@/store/workspace';
import { useDocStream } from './useDocStream';
import { DOC_SCHEMA } from '@/lib/schemas/docs';

export function useWorkspace(ideaId: string, ideaText: string, exampleDocs?: Record<string, string>) {
  const store = useWorkspaceStore();
  const { streamDoc } = useDocStream();
  const hasStarted = useRef(false);
  const isExample = ideaId.startsWith('example_');

  useEffect(() => {
    // Wait for Zustand to hydrate from localStorage
    if (!store._hasHydrated) return;

    // Example data is injected by WorkspaceLayout — skip all streaming
    if (isExample) return;

    // Already active workspace for this idea with same text
    if (store.ideaId === ideaId && store.ideaText === ideaText && (store.isGenerating || store.isComplete)) return;

    // Restore from saved state only if text matches (navigating back from library)
    const saved = store.savedWorkspaces[ideaId];
    if (saved && saved.ideaText === ideaText) {
      store.restoreWorkspace(ideaId, saved);
      return;
    }

    if (hasStarted.current) return;
    hasStarted.current = true;

    store.initWorkspace(ideaId, ideaText);

    async function run() {
      // Overview first (smallest doc, shows immediately), then stagger remaining docs
      const overviewDoc = DOC_SCHEMA[0];
      const otherDocs = DOC_SCHEMA.slice(1);

      const overviewPromise = new Promise<void>(resolve => {
        streamDoc(ideaId, overviewDoc.id, 0, DOC_SCHEMA.length).then(() => resolve());
      });

      const otherPromises = otherDocs.map((doc, i) =>
        new Promise<void>(resolve => {
          setTimeout(async () => {
            await streamDoc(ideaId, doc.id, i + 1, DOC_SCHEMA.length);
            resolve();
          }, (i + 1) * 3000);
        })
      );

      await Promise.all([overviewPromise, ...otherPromises]);
      store.markComplete();
    }

    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ideaId, store._hasHydrated]);

  return { ...store, streamDoc };
}
