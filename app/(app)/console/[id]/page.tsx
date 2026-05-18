'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useWorkspaceStore } from '@/store/workspace';
import dynamic from 'next/dynamic';
import { useTrack } from '@/lib/analytics/useTrack';

const ProductConsole = dynamic(() => import('@/components/console/ProductConsole').then(m => ({ default: m.ProductConsole })), {
  loading: () => <ConsoleLoading />,
});

const LOADING_TIPS = [
  '正在加载产品控制台...',
  '准备分析数据...',
  '连接工作台...',
];

function ConsoleLoading() {
  const [tipIdx, setTipIdx] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setVisible(false);
      setTimeout(() => { setTipIdx(i => (i + 1) % LOADING_TIPS.length); setVisible(true); }, 300);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: '#07080f', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
      <div style={{ position: 'relative', width: 48, height: 48 }}>
        <div style={{ position: 'absolute', inset: 0, border: '2px solid rgba(196,136,58,.2)', borderTopColor: 'rgba(196,136,58,.8)', borderRadius: '50%', animation: 'spin-ring 1s linear infinite' }} />
        <div style={{ position: 'absolute', inset: 6, border: '1.5px solid transparent', borderBottomColor: 'rgba(196,136,58,.5)', borderRadius: '50%', animation: 'spin-ring 1.4s linear infinite reverse' }} />
        <div style={{ position: 'absolute', inset: 12, border: '1px solid transparent', borderRightColor: 'rgba(196,136,58,.3)', borderRadius: '50%', animation: 'spin-ring 1.8s linear infinite' }} />
      </div>
      <p style={{
        fontFamily: 'IBM Plex Mono, monospace', fontSize: 11, color: 'rgba(255,255,255,.35)', letterSpacing: '.08em',
        opacity: visible ? 1 : 0, transition: 'opacity 0.3s ease', minHeight: 18,
      }}>
        {LOADING_TIPS[tipIdx]}
      </p>
    </div>
  );
}

export default function ConsolePage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const store = useWorkspaceStore();
  const track = useTrack();
  const [ideaId, setIdeaId] = useState<string | null>(null);

  useEffect(() => { track('page_view', { page: 'console' }); }, [track]);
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
    return <ConsoleLoading />;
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
