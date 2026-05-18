'use client';

import { useState, useEffect } from 'react';
import { Nav } from '@/components/Nav';
import { LibraryGrid } from '@/components/library/LibraryGrid';
import { useRouter } from 'next/navigation';
import { useTrack } from '@/lib/analytics/useTrack';

interface Idea {
  id: string;
  content: string;
  title: string | null;
  status: string;
  isPublic?: boolean;
  shareToken?: string | null;
  createdAt: string;
}

export default function LibraryPage() {
  const router = useRouter();
  const track = useTrack();
  const [ideas, setIdeas] = useState<Idea[]>([]);

  useEffect(() => { track('page_view', { page: 'library' }); }, [track]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/ideas')
      .then(res => {
        if (res.status === 401) { router.push('/login'); return; }
        return res.json();
      })
      .then(data => { setIdeas(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [router]);

  async function handleDelete(id: string) {
    setIdeas(prev => prev.filter(i => i.id !== id));
    await fetch(`/api/ideas/${id}`, { method: 'DELETE' }).catch(() => null);
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingTop: 56 }}>
        <Nav activePath="/library" />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 'calc(100vh - 56px)' }}>
          <div style={{ fontSize: 14, color: 'var(--muted)' }}>加载中...</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingTop: 56 }}>
      <Nav activePath="/library" />
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '48px 48px 80px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, marginBottom: 32 }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32 }}>我的想法库</h1>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--muted)' }}>
            {ideas?.length ?? 0} 个分析
          </span>
        </div>
        <LibraryGrid ideas={ideas ?? []} onDelete={handleDelete} />
      </div>
    </div>
  );
}
