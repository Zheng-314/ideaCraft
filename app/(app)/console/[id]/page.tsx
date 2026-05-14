'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useWorkspaceStore } from '@/store/workspace';
import dynamic from 'next/dynamic';

const ProductConsole = dynamic(() => import('@/components/console/ProductConsole').then(m => ({ default: m.ProductConsole })), {
  loading: () => (
    <div style={{ minHeight: '100vh', background: '#07080f', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 12, color: 'rgba(255,255,255,.3)', letterSpacing: '.1em' }}>
        LOADING...
      </div>
    </div>
  ),
});

export default function ConsolePage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const store = useWorkspaceStore();
  const [ideaId, setIdeaId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // Resolve params first
  useEffect(() => {
    params.then(({ id }) => setIdeaId(id));
  }, [params]);

  // Gate on both ideaId and store hydration
  useEffect(() => {
    if (!ideaId) return;
    if (!store._hasHydrated) return;

    // Current active workspace
    if (store.ideaId === ideaId && store.isComplete) {
      setReady(true);
      return;
    }

    // Restore from saved workspaces
    const saved = store.savedWorkspaces[ideaId];
    if (saved) {
      store.restoreWorkspace(ideaId, saved);
      setReady(true);
      return;
    }

    // Nothing found — go to workspace (will try to regenerate or redirect)
    router.replace(`/workspace/${ideaId}`);
  }, [ideaId, store._hasHydrated, store.ideaId, store.isComplete, store.savedWorkspaces, store, router]);

  if (!ready || !ideaId) {
    return (
      <div style={{ minHeight: '100vh', background: '#07080f', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 12, color: 'rgba(255,255,255,.3)', letterSpacing: '.1em' }}>
          LOADING...
        </div>
      </div>
    );
  }

  const docStates = store.ideaId === ideaId ? store.docStates : store.savedWorkspaces[ideaId]?.docStates ?? store.docStates;
  const ideaText = store.ideaId === ideaId ? store.ideaText : store.savedWorkspaces[ideaId]?.ideaText ?? store.ideaText;

  return (
    <ProductConsole
      ideaId={ideaId}
      ideaText={ideaText}
      docStates={docStates}
    />
  );
}


