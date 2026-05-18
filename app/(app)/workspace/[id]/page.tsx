'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { WorkspaceLayout } from '@/components/workspace/WorkspaceLayout';
import { useWorkspaceStore } from '@/store/workspace';
import { EXAMPLES } from '@/components/landing/example-data';
import { useTrack } from '@/lib/analytics/useTrack';

export default function WorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const store = useWorkspaceStore();
  const track = useTrack();

  useEffect(() => { track('page_view', { page: 'workspace' }); }, [track]);
  const [idea, setIdea] = useState<{ id: string; content: string } | null>(null);
  const [exampleDocs, setExampleDocs] = useState<Record<string, string> | null>(null);
  const [notFoundId, setNotFoundId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch idea from server
  useEffect(() => {
    const fetchIdea = async () => {
      const { id } = await params;

      // Example showcase — load from pre-written data
      if (id.startsWith('example_')) {
        const exId = id.slice('example_'.length);
        const example = EXAMPLES.find(e => e.id === exId);
        if (example && Object.keys(example.docs).length > 0) {
          setIdea({ id, content: example.idea });
          setExampleDocs(example.docs);
          setLoading(false);
          return;
        }
        router.push('/');
        return;
      }

      // Anonymous session — read from sessionStorage
      if (id.startsWith('anon_')) {
        const storedIdea = sessionStorage.getItem(`anon_idea_${id}`);
        if (storedIdea) {
          setIdea({ id, content: storedIdea });
          setLoading(false);
          return;
        }
        router.push('/');
        return;
      }

      // Authenticated session — fetch from API
      const res = await fetch(`/api/ideas/${id}`);

      if (res.status === 401) {
        router.push('/login');
        return;
      }

      if (res.status === 404) {
        setNotFoundId(id);
        return;
      }

      const data = await res.json();
      setIdea({ id: data.id, content: data.content });
      setLoading(false);
    };

    fetchIdea();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, router]);

  // Handle 404 case — wait for hydration before deciding
  useEffect(() => {
    if (!notFoundId) return;
    if (!store._hasHydrated) return;

    const saved = store.savedWorkspaces[notFoundId];
    if (saved) {
      setIdea({ id: notFoundId, content: saved.ideaText });
      setLoading(false);
      return;
    }

    if (store.ideaId === notFoundId && store.ideaText) {
      setIdea({ id: notFoundId, content: store.ideaText });
      setLoading(false);
      return;
    }

    router.push('/');
  }, [notFoundId, store._hasHydrated, store.savedWorkspaces, store.ideaId, store.ideaText, router, store]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingTop: 56 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 'calc(100vh - 56px)' }}>
          <div style={{ fontSize: 14, color: 'var(--muted)' }}>加载中...</div>
        </div>
      </div>
    );
  }

  if (!idea) {
    return null;
  }

  return <WorkspaceLayout ideaId={idea.id} ideaText={idea.content} exampleDocs={exampleDocs ?? undefined} />;
}

