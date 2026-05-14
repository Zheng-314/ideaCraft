'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useWorkspace } from './useWorkspace';
import { useWorkspaceStore } from '@/store/workspace';
import { DocList } from './DocList';
import { ContentViewer } from './ContentViewer';
import { ProgressBar } from './ProgressBar';
import { Nav } from '@/components/Nav';
import { DOC_SCHEMA } from '@/lib/schemas/docs';

interface WorkspaceLayoutProps {
  ideaId: string;
  ideaText: string;
  exampleDocs?: Record<string, string>;
}
const TIPS = [
  '好的分析需要时间，就像好的产品需要打磨。',
  'AI 正在同时分析市场、用户、技术和商业可行性...',
  '每份文档都由独立的 AI 专家角色生成，确保视角多元。',
  '生成完成后，你可以下载任意文档为 HTML 文件。',
  '总览页会给你一个 GO / MAYBE / NO-GO 的快速决策。',
  '分析报告会保存在你的想法库，随时可以回来查看。',
  '深呼吸，好想法值得认真对待。',
  '正在调用 DeepSeek 深度分析，请稍候...',
];

const DOC_TIPS: Record<string, string[]> = {
  overview: ['正在生成产品总览，评估核心价值...', 'AI 正在给你的想法打分...'],
  insight: ['正在深入分析用户需求和市场机会...', '洞察报告正在生成中...'],
  business: ['正在拆解商业模式和竞品格局...', '商业化路径分析进行中...'],
  tech: ['正在设计技术架构和实现方案...', '技术可行性评估进行中...'],
  finance: ['正在计算用户增长和营收预测...', '财务模型正在跑数字...'],
};

function GeneratingTip({ docStates }: { docStates: Record<string, { status: string }> }) {
  const [tipIndex, setTipIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  // Find which doc is currently generating
  const generatingDocId = Object.entries(docStates).find(([, s]) => s.status === 'generating')?.[0];
  const docSpecificTips = generatingDocId ? DOC_TIPS[generatingDocId] : null;

  // Pool of messages: doc-specific tips first, then general tips
  const pool = docSpecificTips ? [...docSpecificTips, ...TIPS.slice(0, 3)] : TIPS;

  useEffect(() => {
    const interval = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setTipIndex(i => (i + 1) % pool.length);
        setVisible(true);
      }, 400);
    }, 3500);
    return () => clearInterval(interval);
  }, [pool.length]);

  const doneCount = Object.values(docStates).filter(d => d.status === 'done').length;
  const generatingDoc = generatingDocId ? DOC_SCHEMA.find(d => d.id === generatingDocId) : null;

  return (
    <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <span style={{
          display: 'inline-block', width: 12, height: 12,
          border: '2px solid var(--border2)', borderTopColor: 'var(--accent)',
          borderRadius: '50%', animation: 'spin-ring 0.8s linear infinite', flexShrink: 0,
        }} />
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent)', letterSpacing: '0.08em' }}>
          {generatingDoc ? `正在生成：${generatingDoc.title}` : `AI 分析中 (${doneCount}/5)`}
        </span>
      </div>
      <p style={{
        fontSize: 11, color: 'var(--muted)', lineHeight: 1.55,
        opacity: visible ? 1 : 0, transition: 'opacity 0.4s ease', minHeight: 28,
      }}>
        {pool[tipIndex]}
      </p>
    </div>
  );
}

export function WorkspaceLayout({ ideaId, ideaText, exampleDocs }: WorkspaceLayoutProps) {
  const {
    docStates, activeDocId, progressPercent, isGenerating, isComplete, setActiveDoc, streamDoc,
  } = useWorkspace(ideaId, ideaText, exampleDocs);

  const store = useWorkspaceStore();
  const router = useRouter();
  const isExample = ideaId.startsWith('example_');
  const isAnonymous = ideaId.startsWith('anon_');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [migrating, setMigrating] = useState(false);

  // Initialize store for example data — sets all docs to 'done' immediately
  useEffect(() => {
    if (!isExample || !exampleDocs || !store._hasHydrated) return;
    store.initWorkspace(ideaId, ideaText);
    for (const [docId, content] of Object.entries(exampleDocs)) {
      store.setDocDone(docId, content);
    }
    store.markComplete();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isExample, store._hasHydrated]);

  // Auto-close drawer when a doc is selected on mobile
  function handleSelectDoc(id: string) {
    setActiveDoc(id);
    setSidebarOpen(false);
  }

  // Close drawer on Escape
  useEffect(() => {
    if (!sidebarOpen) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setSidebarOpen(false); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [sidebarOpen]);

  // Auto-migrate anonymous workspace to account after login
  useEffect(() => {
    if (!isAnonymous || !isComplete || migrating) return;

    let cancelled = false;
    async function migrate() {
      try {
        const userRes = await fetch('/api/auth/user');
        const userData = await userRes.json();
        if (!userData.user) return; // Not logged in, keep showing "login to save"

        setMigrating(true);

        // Collect all document contents
        const documents: Record<string, { content: string | null }> = {};
        for (const [docId, state] of Object.entries(docStates)) {
          if (state.status === 'done' && state.content) {
            documents[docId] = { content: state.content };
          }
        }

        const res = await fetch('/api/ideas/migrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: ideaText, documents }),
        });

        if (!res.ok) throw new Error('Migration failed');
        const { id } = await res.json();
        if (cancelled) return;

        // Clean up anonymous data from store
        const { savedWorkspaces, ...rest } = store;
        const cleaned = { ...savedWorkspaces };
        delete cleaned[ideaId];
        // Redirect to permanent workspace
        router.replace(`/workspace/${id}`);
      } catch (err) {
        console.error('[migrate]', err);
        if (!cancelled) setMigrating(false);
      }
    }

    migrate();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAnonymous, isComplete]);

  const hasErrors = Object.values(docStates).some(d => d.status === 'error');

  return (
    <div style={{ paddingTop: 56 }}>
      <Nav />
      <button
        type="button"
        className="workspace-toggle"
        aria-label={sidebarOpen ? '关闭文档列表' : '打开文档列表'}
        aria-expanded={sidebarOpen}
        onClick={() => setSidebarOpen(o => !o)}
      >
        {sidebarOpen ? '✕' : '☰'} 文档
      </button>
      <div className="workspace-shell">

        {isAnonymous && (
          <div style={{
            width: '100%', padding: '10px 20px',
            background: migrating ? 'rgba(45,122,79,0.08)' : 'rgba(245,158,11,0.08)',
            borderBottom: migrating ? '1px solid rgba(45,122,79,0.2)' : '1px solid rgba(245,158,11,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            fontSize: 12, color: 'var(--text2)', flexShrink: 0,
          }}>
            {migrating ? (
              <>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{
                    display: 'inline-block', width: 12, height: 12,
                    border: '2px solid rgba(45,122,79,0.3)', borderTopColor: '#2d7a4f',
                    borderRadius: '50%', animation: 'spin-ring 0.8s linear infinite',
                  }} />
                  正在保存到你的账户...
                </span>
              </>
            ) : (
              <>
                <span>当前为试用模式，数据仅保存在当前标签页。关闭后将丢失。</span>
                <a href={`/login?next=/workspace/${ideaId}`} style={{ color: 'var(--accent)', fontWeight: 600, textDecoration: 'none', flexShrink: 0, marginLeft: 16 }}>
                  登录并保存 →
                </a>
              </>
            )}
          </div>
        )}

        <div
          className="workspace-backdrop"
          data-open={sidebarOpen}
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />

        {/* LEFT PANEL */}
        <aside className="workspace-sidebar" data-open={sidebarOpen}>
          {/* Header */}
          <div style={{ padding: '20px 20px 12px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 5 }}>
              分析报告
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text2)', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', marginBottom: 10 }}>
              {ideaText}
            </div>
            {isGenerating && (
              <div style={{
                fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent)',
                letterSpacing: '0.06em', marginBottom: 8,
              }}>
                正在生成第 {Object.values(docStates).filter(d => d.status === 'done').length + 1}/{DOC_SCHEMA.length} 份文档...
              </div>
            )}
            <ProgressBar percent={progressPercent} />
          </div>

          {/* Doc list — no scroll, all 5 items always visible */}
          <DocList
            docStates={docStates}
            activeDocId={activeDocId}
            onSelect={handleSelectDoc}
            onRetry={(docId) => {
              const index = DOC_SCHEMA.findIndex(d => d.id === docId);
              if (index >= 0) streamDoc(ideaId, docId, index, DOC_SCHEMA.length);
            }}
          />

          {/* Spacer pushes footer to bottom */}
          <div style={{ flex: 1 }} />

          {/* Footer — complete */}
          {isComplete && (
            <div style={{ padding: '14px 16px', borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 7, flexShrink: 0 }}>
              <a
                href={`/console/${ideaId}`}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                  padding: '9px 16px',
                  background: 'var(--console-bg)',
                  color: 'var(--console-fg)', borderRadius: 7, fontSize: 12.5, fontWeight: 600, textDecoration: 'none',
                  border: '1.5px solid var(--console-border)',
                  boxShadow: 'var(--console-glow)',
                  letterSpacing: '0.02em',
                }}
              >
                <span style={{ fontSize: 10, opacity: 0.8 }}>◈</span>
                产品控制台
                <span style={{ fontSize: 10, opacity: 0.6, fontFamily: 'var(--font-mono)' }}>↗</span>
              </a>
              {isAnonymous ? (
                <a href={`/login?next=/workspace/${ideaId}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px 16px', background: 'var(--accent)', color: '#000', borderRadius: 6, fontSize: 12.5, fontWeight: 600, textDecoration: 'none' }}>
                  登录并保存
                </a>
              ) : (
                <a href="/library" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px 16px', background: 'var(--accent)', color: '#000', borderRadius: 6, fontSize: 12.5, fontWeight: 600, textDecoration: 'none' }}>
                  返回想法库
                </a>
              )}
              <a href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px 16px', border: '1px solid var(--border2)', color: 'var(--text2)', borderRadius: 6, fontSize: 12.5, textDecoration: 'none' }}>
                ◎ 分析新想法
              </a>
            </div>
          )}

          {/* Footer — generating */}
          {isGenerating && <GeneratingTip docStates={docStates} />}

          {/* Footer — has errors but not generating */}
          {!isGenerating && !isComplete && hasErrors && (
            <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
              <p style={{ fontSize: 11, color: 'var(--red)', marginBottom: 8, lineHeight: 1.5 }}>
                部分报告生成失败，可能是 AI 接口繁忙。
              </p>
              <a href={`/workspace/${ideaId}`} style={{ fontSize: 11, color: 'var(--accent)', fontFamily: 'var(--font-mono)', cursor: 'pointer' }}
                onClick={e => { e.preventDefault(); window.location.reload(); }}>
                → 刷新重试
              </a>
            </div>
          )}
        </aside>

        {/* RIGHT PANEL */}
        <div className="workspace-content" style={{ flex: 1, overflow: 'hidden', background: 'var(--bg)', position: 'relative', display: 'flex', flexDirection: 'column' }}>
          <ContentViewer
            ideaText={ideaText}
            activeDocId={activeDocId}
            docStates={docStates}
            isComplete={isComplete}
            isAnonymous={isAnonymous}
            onSelectDoc={handleSelectDoc}
            onRetry={(docId) => {
              const index = DOC_SCHEMA.findIndex(d => d.id === docId);
              if (index >= 0) streamDoc(ideaId, docId, index, DOC_SCHEMA.length);
            }}
          />
        </div>

      </div>
    </div>
  );
}
