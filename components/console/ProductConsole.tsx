'use client';

import { useState, useRef, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { DOC_SCHEMA } from '@/lib/schemas/docs';
import { buildProductBrief, type ProductBriefData, type AIBriefData } from '@/lib/utils/decision-card';
import { DocReader } from '@/components/workspace/DocReader';
import { RefineChat } from '@/components/console/RefineChat';
import { renderDiffHtml, type PendingChange } from '@/lib/utils/diff-highlight';
import { useWorkspaceStore, type DocState } from '@/store/workspace';

interface ProductConsoleProps {
  ideaId: string;
  ideaText: string;
  docStates: Record<string, DocState>;
}

const NODE_COLOR: Record<string, string> = {
  overview: '#a8722a',
  insight:  '#c4873a',
  business: '#2563ab',
  tech:     '#2d7a4f',
  finance:  '#7c3acd',
};

function shortTitle(text: string, words = 7) {
  const w = text.trim().split(/\s+/);
  return w.slice(0, words).join(' ') + (w.length > words ? '…' : '');
}

function charCount(html: string): number {
  return html.replace(/<[^>]*>/g, '').replace(/\s+/g, '').length;
}

// ── Score Hero (overview) ──────────────────────────────────────────────────────

function ScoreHero({ brief, ideaText }: { brief: ProductBriefData; ideaText: string }) {
  const vc = brief.verdict === 'GO' ? '#2d7a4f' : brief.verdict === 'MAYBE' ? '#c96a1a' : '#be3a3a';
  const circ = 2 * Math.PI * 42;
  const verdictLabel = brief.verdict === 'GO' ? '值得做' : brief.verdict === 'MAYBE' ? '谨慎推进' : '需重新聚焦';
  const verdictIcon = brief.verdict === 'GO' ? '✓' : brief.verdict === 'MAYBE' ? '~' : '✕';

  return (
    <div style={{ padding: '28px 32px 20px', borderBottom: '1px solid var(--border)' }}>
      <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
        <div style={{ position: 'relative', width: 90, height: 90, flexShrink: 0 }}>
          <svg viewBox="0 0 100 100" style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}>
            <circle cx="50" cy="50" r="42" fill="none" stroke="var(--border)" strokeWidth="4" />
            <motion.circle cx="50" cy="50" r="42" fill="none" stroke={vc} strokeWidth="4"
              strokeLinecap="round"
              initial={{ strokeDasharray: `0 ${circ}` }}
              animate={{ strokeDasharray: `${circ * brief.score / 100} ${circ}` }}
              transition={{ duration: 1.2, delay: 0.1, ease: 'easeOut' }}
              style={{ filter: `drop-shadow(0 0 4px ${vc}30)` }}
            />
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 32, color: 'var(--text)', lineHeight: 1, letterSpacing: '-1px' }}>{brief.score}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--muted)', marginTop: 2, letterSpacing: '.06em' }}>SCORE</span>
          </div>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <span style={{
            display: 'inline-block', marginBottom: 8,
            fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, letterSpacing: '.05em',
            color: vc, background: `${vc}12`, padding: '3px 10px', borderRadius: 20,
          }}>
            {verdictIcon} {verdictLabel}
          </span>
          <p style={{ fontSize: 14, color: 'var(--text)', lineHeight: 1.7, margin: '0 0 4px', fontWeight: 500 }}>
            {brief.summaryLine}
          </p>
          <p style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.6, margin: 0 }}>
            {brief.verdictReason}
          </p>
          <p style={{
            fontSize: 10, color: 'var(--muted)', marginTop: 8,
            fontFamily: 'var(--font-mono)', letterSpacing: '.02em',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            &ldquo;{ideaText.trim().slice(0, 80)}{ideaText.trim().length > 80 ? '…' : ''}&rdquo;
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Insight Strip ──────────────────────────────────────────────────────────────

function InsightStrip({ brief }: { brief: ProductBriefData }) {
  if (!brief.highlights?.length && !brief.risks?.length) return null;
  return (
    <div style={{ display: 'flex', gap: 12, padding: '20px 32px' }}>
      {brief.highlights?.length > 0 && (
        <div style={{ flex: 1, padding: '14px 16px', background: 'var(--green-bg)', borderRadius: 8, border: '1px solid rgba(45,122,79,.12)' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--green)', letterSpacing: '.1em', textTransform: 'uppercase', fontWeight: 700, marginBottom: 6 }}>最大机会</div>
          {brief.highlights.slice(0, 2).map((h, i) => (
            <p key={i} style={{ fontSize: 12, color: 'var(--text)', lineHeight: 1.6, margin: '0 0 3px' }}>
              <span style={{ color: 'var(--green)', fontWeight: 700 }}>{i + 1}.</span> {h}
            </p>
          ))}
        </div>
      )}
      {brief.risks?.length > 0 && (
        <div style={{ flex: 1, padding: '14px 16px', background: 'var(--red-bg)', borderRadius: 8, border: '1px solid rgba(190,58,58,.1)' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--red)', letterSpacing: '.1em', textTransform: 'uppercase', fontWeight: 700, marginBottom: 6 }}>最大挑战</div>
          {brief.risks.slice(0, 2).map((r, i) => (
            <p key={i} style={{ fontSize: 12, color: 'var(--text)', lineHeight: 1.6, margin: '0 0 3px' }}>
              <span style={{ color: 'var(--red)', fontWeight: 700 }}>{i + 1}.</span> {r}
            </p>
          ))}
          {brief.firstAction && (
            <div style={{ marginTop: 6, paddingTop: 6, borderTop: '1px solid rgba(190,58,58,.1)' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--accent)', letterSpacing: '.08em', textTransform: 'uppercase', fontWeight: 600 }}>现在就该做的 → </span>
              <span style={{ fontSize: 11, color: 'var(--text)', fontWeight: 500 }}>{brief.firstAction}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Reader CSS ─────────────────────────────────────────────────────────────────

const READER_CSS = `
  .console-reader h3{font-size:15px;font-weight:600;color:var(--text);margin:24px 0 8px;border-bottom:1px solid var(--border);padding-bottom:6px}
  .console-reader h4{font-size:12px;font-weight:600;color:var(--text2);text-transform:uppercase;letter-spacing:.06em;margin:16px 0 6px}
  .console-reader p{font-size:13.5px;color:var(--text2);line-height:1.78;margin:0 0 12px}
  .console-reader ul,.console-reader ol{font-size:13.5px;color:var(--text2);line-height:1.75;padding-left:20px;margin:0 0 12px}
  .console-reader li{margin-bottom:4px}
  .console-reader table{width:100%;border-collapse:collapse;margin:12px 0;font-size:13px}
  .console-reader th{color:var(--text2);font-size:10px;text-transform:uppercase;letter-spacing:.06em;padding:7px 12px;text-align:left;border-bottom:2px solid var(--border);font-weight:600;background:var(--surface2)}
  .console-reader td{color:var(--text2);padding:7px 12px;border-bottom:1px solid var(--border);font-size:13px}
  .console-reader tr:hover td{background:var(--surface2)}
  .console-reader .highlight{background:var(--accent-dim);border-left:3px solid var(--accent);padding:10px 14px;margin:12px 0;border-radius:0 6px 6px 0;font-size:13px;color:var(--text);line-height:1.7}
  .console-reader .tag{display:inline-block;background:var(--surface2);border:1px solid var(--border2);border-radius:4px;padding:2px 7px;font-size:12px;margin:2px;color:var(--text2)}
  .console-reader .risk-badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600}
  .console-reader .risk-high{background:var(--red-bg);color:var(--red)}
  .console-reader .risk-med{background:rgba(201,106,26,.1);color:#b45309}
  .console-reader .risk-low{background:var(--green-bg);color:var(--green)}
`;

// ── Main Console ───────────────────────────────────────────────────────────────

export function ProductConsole({ ideaId, ideaText, docStates }: ProductConsoleProps) {
  const router = useRouter();
  const nameRef = useRef<HTMLInputElement>(null);
  const setDocDone = useWorkspaceStore(s => s.setDocDone);

  // Default to overview
  const [activeDocId, setActiveDocId] = useState<string | null>('overview');
  const [renaming, setRenaming] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [currentTitle, setCurrentTitle] = useState<string | null>(null);
  const [showDelete, setShowDelete] = useState(false);

  const [pendingChange, setPendingChange] = useState<PendingChange | null>(null);
  const [confirmResult, setConfirmResult] = useState<'confirmed' | 'cancelled' | null>(null);
  const [justApplied, setJustApplied] = useState(false);

  const doneCount = Object.values(docStates).filter(d => d.status === 'done').length;
  const allDone = doneCount === DOC_SCHEMA.length;
  const displayTitle = currentTitle || shortTitle(ideaText);

  const aiBriefData = useMemo<AIBriefData | null>(() => {
    if (docStates.overview?.status !== 'done' || !docStates.overview?.content) return null;
    try {
      const cleaned = docStates.overview.content.replace(/```json|```/g, '').trim();
      const data = JSON.parse(cleaned);
      if (data.score && data.verdict && data.summaryLine) return data;
    } catch {}
    return null;
  }, [docStates.overview?.status, docStates.overview?.content]);

  const brief = aiBriefData ?? buildProductBrief(ideaText);
  const scoreColor = brief.verdict === 'GO' ? '#2d7a4f' : brief.verdict === 'MAYBE' ? '#c96a1a' : '#be3a3a';
  const isGenerating = Object.values(docStates).some(d => d.status === 'generating');

  const totalWords = Object.values(docStates)
    .filter(d => d.status === 'done' && d.content)
    .reduce((sum, d) => sum + (d.content?.replace(/<[^>]*>/g, '').length ?? 0), 0);

  const startRename = useCallback(() => {
    setNameInput(currentTitle || shortTitle(ideaText, 10));
    setRenaming(true);
    setTimeout(() => nameRef.current?.focus(), 50);
  }, [currentTitle, ideaText]);

  const submitRename = useCallback(async () => {
    const t = nameInput.trim();
    if (!t) { setRenaming(false); return; }
    setCurrentTitle(t);
    setRenaming(false);
    await fetch(`/api/ideas/${ideaId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: t }),
    });
  }, [nameInput, ideaId]);

  const handleDelete = useCallback(async () => {
    await fetch(`/api/ideas/${ideaId}`, { method: 'DELETE' });
    router.push('/library');
  }, [ideaId, router]);

  const handleExport = useCallback(() => {
    const sections = DOC_SCHEMA.map(doc => {
      const content = docStates[doc.id]?.content ?? '<p>暂无内容</p>';
      const color = NODE_COLOR[doc.id] || '#a8722a';
      return `<section style="margin-bottom:52px;padding-bottom:52px;border-bottom:1px solid #e8e4de">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:18px">
          <div style="width:3px;height:26px;border-radius:2px;background:${color}"></div>
          <div><div style="font-family:monospace;font-size:9px;color:${color};letter-spacing:.1em;text-transform:uppercase">${doc.num}</div>
          <h2 style="font-size:20px;margin:2px 0 0;font-weight:400;color:#1a1706">${doc.title}</h2></div>
        </div>${content}</section>`;
    }).join('\n');
    const html = `<!DOCTYPE html><html lang="zh"><head><meta charset="UTF-8"/><title>${displayTitle}</title>
<style>body{font-family:system-ui,sans-serif;max-width:800px;margin:40px auto;padding:0 24px;color:#1a1706;line-height:1.7}
table{width:100%;border-collapse:collapse}th,td{padding:9px 12px;border-bottom:1px solid #e8e4de;text-align:left}
th{font-size:10px;text-transform:uppercase;color:#8b7d6b}
.highlight{background:rgba(168,114,42,.07);border-left:3px solid #a8722a;padding:12px 16px;margin:12px 0;border-radius:0 6px 6px 0}
.tag{display:inline-block;background:#f0ece6;border-radius:4px;padding:2px 7px;font-size:12px;margin:2px}
.risk-high{background:#fee2e2;color:#dc2626}.risk-med{background:#fef3c7;color:#d97706}.risk-low{background:#dcfce7;color:#16a34a}
</style></head><body>
<header style="margin-bottom:44px;padding-bottom:28px;border-bottom:2px solid #a8722a">
<div style="font-family:monospace;font-size:9px;color:#a8722a;letter-spacing:.12em;text-transform:uppercase;margin-bottom:8px">IdeaCraft · 产品分析报告</div>
<h1 style="font-size:26px;margin:0 0 10px;font-weight:400">${displayTitle}</h1>
<p style="font-size:13px;color:#6b6456;margin:0">${ideaText}</p></header>
${sections}</body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${displayTitle}.html`; a.click();
    URL.revokeObjectURL(url);
  }, [docStates, displayTitle, ideaText]);

  const handlePreview = useCallback((change: PendingChange) => {
    setPendingChange(change);
    setActiveDocId(change.docId);
  }, []);

  const handleConfirmChange = useCallback(() => {
    if (!pendingChange) return;
    const content = docStates[pendingChange.docId]?.content;
    if (content) {
      const newContent = content.replace(pendingChange.original, pendingChange.replacement);
      setDocDone(pendingChange.docId, newContent);
    }
    setPendingChange(null);
    setConfirmResult('confirmed');
    setJustApplied(true);
    setTimeout(() => setJustApplied(false), 2000);
  }, [pendingChange, docStates, setDocDone]);

  const handleCancelChange = useCallback(() => {
    setPendingChange(null);
    setConfirmResult('cancelled');
  }, []);

  const activeState = activeDocId ? docStates[activeDocId] : null;
  const activeDocInfo = activeDocId ? DOC_SCHEMA.find(d => d.id === activeDocId) : null;
  const isOverview = activeDocId === 'overview';

  // Nav: prev/next in full DOC_SCHEMA (including overview)
  const allDocs = DOC_SCHEMA;
  const currentIdx = activeDocId ? allDocs.findIndex(d => d.id === activeDocId) : -1;
  const prevDoc = currentIdx > 0 ? allDocs[currentIdx - 1] : null;
  const nextDoc = currentIdx < allDocs.length - 1 ? allDocs[currentIdx + 1] : null;

  return (
    <>
      <style>{`
        @keyframes spin { from{transform:rotate(0)} to{transform:rotate(360deg)} }
        .sidebar-item{transition:background .12s,border-color .12s}
        .sidebar-item:hover{background:var(--surface2)}
        .sidebar-item.active{background:var(--accent-dim)}
      `}</style>

      <div style={{ width: '100vw', height: '100vh', background: 'var(--bg)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>

        {/* ── Top bar ── */}
        <div style={{
          height: 48, flexShrink: 0, zIndex: 60,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 20px',
          background: 'var(--surface)', borderBottom: '1px solid var(--border)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button onClick={() => router.push(`/workspace/${ideaId}`)} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '5px 12px', borderRadius: 7,
              background: 'var(--bg)', border: '1px solid var(--border)',
              color: 'var(--text2)', fontSize: 12, cursor: 'pointer',
              fontFamily: 'var(--font-body)', transition: 'all .15s',
            }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--text)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text2)'; }}
            >
              ← 返回工作台
            </button>

            {/* Product name (renamable) */}
            {renaming ? (
              <input ref={nameRef} value={nameInput}
                onChange={e => setNameInput(e.target.value)}
                onBlur={submitRename}
                onKeyDown={e => { if (e.key === 'Enter') submitRename(); if (e.key === 'Escape') setRenaming(false); }}
                style={{
                  background: 'transparent', border: 'none', outline: 'none',
                  borderBottom: '1.5px solid var(--accent)',
                  color: 'var(--text)', fontSize: 14, fontWeight: 500,
                  width: 260, padding: '2px 0',
                  fontFamily: 'var(--font-display)',
                }}
              />
            ) : (
              <div onClick={startRename} title="点击重命名" style={{ cursor: 'text', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{
                  fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 500,
                  color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 260,
                }}>
                  {displayTitle}
                </span>
                <svg width="12" height="12" viewBox="0 0 14 14" style={{ opacity: 0.2, flexShrink: 0 }}>
                  <path d="M8.5 2.5l3 3-8 8H2v-2.5l8-8z" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                </svg>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginRight: 4 }}>
              <div style={{ width: 60, height: 3, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
                <motion.div
                  style={{ height: '100%', background: allDone ? scoreColor : 'var(--accent)', borderRadius: 2 }}
                  animate={{ width: `${(doneCount / DOC_SCHEMA.length) * 100}%` }}
                  transition={{ type: 'spring', stiffness: 80, damping: 20 }}
                />
              </div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--muted)' }}>{doneCount}/{DOC_SCHEMA.length}</span>
            </div>
            <button className="console-top-btn" onClick={handleExport} style={topBtnSt}>↓ 导出报告</button>
          </div>
        </div>

        {/* ── 3-panel layout ── */}
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex' }}>

          {/* ── LEFT sidebar (220px) ── */}
          <aside style={{
            width: 220, flexShrink: 0,
            background: 'var(--surface)',
            borderRight: '1px solid var(--border)',
            display: 'flex', flexDirection: 'column',
          }}>
            {/* Sidebar header */}
            <div style={{ padding: '14px 16px 10px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--muted)', letterSpacing: '.1em', textTransform: 'uppercase', fontWeight: 700 }}>
                文档目录
              </div>
            </div>

            {/* Doc list */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '6px 0' }}>
              {allDocs.map(doc => {
                const state = docStates[doc.id];
                const status = state?.status ?? 'pending';
                const isActive = activeDocId === doc.id;
                const isDone = status === 'done';
                const isGen = status === 'generating';
                const color = NODE_COLOR[doc.id];
                const words = isDone && state?.content ? charCount(state.content) : 0;

                return (
                  <div
                    key={doc.id}
                    className={`sidebar-item${isActive ? ' active' : ''}`}
                    onClick={() => { setActiveDocId(doc.id); setPendingChange(null); }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '8px 16px', cursor: 'pointer',
                      borderLeft: `3px solid ${isActive ? color : 'transparent'}`,
                    }}
                  >
                    {/* Status dot */}
                    {isDone ? (
                      <svg width="14" height="14" viewBox="0 0 14 14" style={{ flexShrink: 0 }}>
                        <circle cx="7" cy="7" r="6" fill={`${color}15`} stroke={color} strokeWidth="1" />
                        <path d="M4.5 7l2 2 3-3" fill="none" stroke={color} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : isGen ? (
                      <svg width="14" height="14" viewBox="0 0 14 14" style={{ flexShrink: 0, animation: 'spin 1s linear infinite' }}>
                        <circle cx="7" cy="7" r="6" fill="none" stroke={`${color}25`} strokeWidth="1" />
                        <path d="M7 1 A6 6 0 0 1 13 7" fill="none" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
                      </svg>
                    ) : (
                      <svg width="14" height="14" viewBox="0 0 14 14" style={{ flexShrink: 0 }}>
                        <circle cx="7" cy="7" r="6" fill="none" stroke="var(--border2)" strokeWidth="1" />
                      </svg>
                    )}

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{
                        fontFamily: 'var(--font-mono)', fontSize: 8, color: isActive ? color : 'var(--muted)',
                        letterSpacing: '.08em', textTransform: 'uppercase', marginBottom: 2,
                      }}>
                        {doc.num}
                      </div>
                      <div style={{
                        fontSize: 12, color: isDone ? 'var(--text)' : isGen ? 'var(--text2)' : 'var(--muted)',
                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        fontWeight: isActive ? 500 : 400,
                      }}>
                        {doc.title}
                      </div>
                    </div>

                    {isDone && words > 0 && (
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--muted)', flexShrink: 0 }}>
                        {words > 1000 ? `${(words / 1000).toFixed(1)}k` : words}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Sidebar footer */}
            <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--muted)' }}>
                {doneCount}/{allDocs.length} 份报告
              </span>
              <button onClick={() => router.push(`/workspace/${ideaId}`)} style={{
                fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent)',
                background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', padding: 0,
              }}>
                查看文档视图 →
              </button>
              <button onClick={() => setShowDelete(true)} style={{
                fontFamily: 'var(--font-mono)', fontSize: 10, color: 'rgba(180,60,60,.4)',
                background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', padding: 0,
                transition: 'color .15s',
              }}
                onMouseEnter={e => { e.currentTarget.style.color = 'var(--red)'; }}
                onMouseLeave={e => { e.currentTarget.style.color = 'rgba(180,60,60,.4)'; }}
              >
                删除此想法
              </button>
            </div>
          </aside>

          {/* ── CENTER panel ── */}
          <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            {/* Doc header */}
            {activeDocInfo && (
              <div style={{
                padding: '20px 32px 14px', borderBottom: '1px solid var(--border)', flexShrink: 0,
                background: 'var(--surface)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50', background: NODE_COLOR[activeDocId!], boxShadow: `0 0 6px ${NODE_COLOR[activeDocId!]}60` }} />
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--muted)', letterSpacing: '.1em', textTransform: 'uppercase' }}>
                    {activeDocInfo.num}
                  </span>
                </div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--text)', fontWeight: 400, margin: 0, letterSpacing: '-0.3px' }}>
                  {activeDocInfo.title}
                </h2>
                {activeDocInfo.subtitle && (
                  <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', margin: '4px 0 0', letterSpacing: '.02em' }}>
                    {activeDocInfo.subtitle}
                  </p>
                )}
              </div>
            )}

            {/* Confirm/cancel banner */}
            {pendingChange && pendingChange.docId === activeDocId && (
              <div style={{
                padding: '10px 32px',
                background: 'rgba(168,114,42,.06)',
                borderBottom: '1px solid rgba(168,114,42,.18)',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                flexShrink: 0,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)', animation: 'pulse-dot 1.2s infinite' }} />
                  <span style={{ fontSize: 12, color: 'var(--text)', fontWeight: 500 }}>确认修改？</span>
                  <span style={{ fontSize: 11, color: 'var(--muted)' }}>{pendingChange.label}</span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={handleCancelChange} style={{
                    padding: '5px 14px', borderRadius: 6,
                    background: 'transparent', border: '1px solid var(--border)',
                    color: 'var(--text2)', fontSize: 12, cursor: 'pointer', fontFamily: 'var(--font-body)',
                  }}>取消</button>
                  <button onClick={handleConfirmChange} style={{
                    padding: '5px 14px', borderRadius: 6,
                    background: 'var(--accent)', border: 'none',
                    color: '#000', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-body)',
                  }}>确认应用</button>
                </div>
              </div>
            )}

            {/* Just-applied flash */}
            {justApplied && !pendingChange && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                style={{
                  padding: '6px 32px',
                  background: 'rgba(45,122,79,.06)',
                  borderBottom: '1px solid rgba(45,122,79,.15)',
                  display: 'flex', alignItems: 'center', gap: 8,
                  flexShrink: 0,
                }}
              >
                <svg width="12" height="12" viewBox="0 0 12 12">
                  <circle cx="6" cy="6" r="5" fill="rgba(45,122,79,.15)" stroke="#2d7a4f" strokeWidth="1" />
                  <path d="M4 6l1.5 1.5 3-3" fill="none" stroke="#2d7a4f" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#2d7a4f', letterSpacing: '.04em' }}>内容已更新</span>
              </motion.div>
            )}

            {/* Content area */}
            <div style={{ flex: 1, overflowY: 'auto', background: 'var(--bg)' }}>
              <style>{READER_CSS}</style>

              {/* Overview */}
              {isOverview && (
                <div>
                  <ScoreHero brief={brief} ideaText={ideaText} />
                  <InsightStrip brief={brief} />
                  {brief.dimensions?.length > 0 && (
                    <div style={{ padding: '0 32px 24px' }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--muted)', letterSpacing: '.1em', textTransform: 'uppercase', fontWeight: 700, marginBottom: 10 }}>
                        维度评估
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        {brief.dimensions.map(d => {
                          const sigColor = { positive: '#2d7a4f', neutral: '#c96a1a', concern: '#be3a3a' } as const;
                          const c = sigColor[d.signal];
                          return (
                            <div key={d.num} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 14px', borderRadius: 8, background: 'var(--surface)', border: '1px solid var(--border)' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0, minWidth: 60 }}>
                                <div style={{ width: 5, height: 5, borderRadius: '50%', flexShrink: 0, background: c }} />
                                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: c, letterSpacing: '.06em', textTransform: 'uppercase', fontWeight: 700 }}>{d.title}</span>
                              </div>
                              <p style={{ fontSize: 11.5, color: 'var(--text2)', lineHeight: 1.5, margin: 0 }}>{d.assessment}</p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Analysis doc */}
              {!isOverview && activeState?.content && (
                <div style={{ padding: '24px 32px 56px' }}>
                  <div className="console-reader">
                    {pendingChange && pendingChange.docId === activeDocId ? (
                      <div dangerouslySetInnerHTML={renderDiffHtml(activeState.content, pendingChange.original, pendingChange.replacement)} />
                    ) : (
                      <DocReader content={activeState.content} />
                    )}
                  </div>
                </div>
              )}

              {/* Generating state */}
              {activeDocId && activeState?.status === 'generating' && (
                <div style={{ padding: '48px 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
                  <div style={{ position: 'relative', width: 48, height: 48 }}>
                    <div style={{ position: 'absolute', inset: 0, border: '2px solid var(--border)', borderTopColor: NODE_COLOR[activeDocId], borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                    <div style={{ position: 'absolute', inset: 8, border: '1.5px solid transparent', borderBottomColor: NODE_COLOR[activeDocId], borderRadius: '50%', animation: 'spin 1.4s linear infinite reverse', opacity: 0.6 }} />
                  </div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)' }}>正在生成...</span>
                </div>
              )}

              {/* No content */}
              {activeDocId && !isOverview && (!activeState || activeState.status === 'pending') && (
                <div style={{ padding: '48px 32px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: 13, color: 'var(--muted)' }}>等待生成</span>
                </div>
              )}
            </div>

            {/* Bottom navigation */}
            <div style={{
              padding: '8px 24px', borderTop: '1px solid var(--border)', flexShrink: 0,
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              background: 'var(--surface)',
            }}>
              <button onClick={() => prevDoc && setActiveDocId(prevDoc.id)} disabled={!prevDoc} style={{ ...navBtnSt, opacity: prevDoc ? 1 : 0.3 }}>
                ← {prevDoc ? prevDoc.title : ''}
              </button>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--muted)' }}>
                {currentIdx + 1}/{allDocs.length}
              </span>
              <button onClick={() => nextDoc && setActiveDocId(nextDoc.id)} disabled={!nextDoc} style={{ ...navBtnSt, opacity: nextDoc ? 1 : 0.3 }}>
                {nextDoc ? nextDoc.title : ''} →
              </button>
            </div>
          </div>

          {/* ── RIGHT sidebar (AI chat, always visible) ── */}
          <div style={{
            width: 380, flexShrink: 0,
            borderLeft: '1px solid var(--border)',
            overflow: 'hidden',
          }}>
            <RefineChat
              reportContent={activeState?.content || DOC_SCHEMA.filter(d => d.id !== 'overview').map(d => docStates[d.id]?.content).find(Boolean) || ''}
              reportTitle={activeDocInfo?.title || '综合概览'}
              ideaText={ideaText}
              activeDocId={activeDocId}
              contentDocId={activeState?.content ? activeDocId! : (DOC_SCHEMA.filter(d => d.id !== 'overview').find(d => docStates[d.id]?.content)?.id || 'overview')}
              pendingChange={pendingChange}
              confirmResult={confirmResult}
              onPreview={handlePreview}
              onConfirmResultConsumed={() => setConfirmResult(null)}
              onDocChange={(docId) => { setActiveDocId(docId); setPendingChange(null); }}
              onClose={() => {}}
            />
          </div>

        </div>

        {/* ── Bottom status bar ── */}
        <div style={{
          height: 32, flexShrink: 0, zIndex: 55,
          background: 'var(--surface)', borderTop: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 20px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {isGenerating ? (
              <>
                <svg width="10" height="10" viewBox="0 0 12 12" style={{ animation: 'spin 1s linear infinite' }}>
                  <circle cx="6" cy="6" r="5" fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="8 20" />
                </svg>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--accent)', letterSpacing: '.04em' }}>正在生成分析报告...</span>
              </>
            ) : allDone ? (
              <>
                <svg width="10" height="10" viewBox="0 0 12 12">
                  <circle cx="6" cy="6" r="5" fill="var(--green-bg)" stroke="var(--green)" strokeWidth="1" />
                  <path d="M4 6l1.5 1.5 3-3" fill="none" stroke="var(--green)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--green)', letterSpacing: '.04em' }}>分析完成</span>
              </>
            ) : (
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--muted)', letterSpacing: '.04em' }}>
                {doneCount}/{DOC_SCHEMA.length} 份报告已完成
              </span>
            )}
          </div>
          {totalWords > 0 && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--muted)', letterSpacing: '.04em' }}>
              {DOC_SCHEMA.length} 份报告 · 约 {totalWords.toLocaleString()} 字
            </span>
          )}
        </div>

        {/* ── Delete modal ── */}
        {showDelete && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,.28)', backdropFilter: 'blur(8px)' }}>
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18, padding: '36px 40px', width: 360, textAlign: 'center', boxShadow: '0 12px 72px rgba(0,0,0,.13)' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--text)', marginBottom: 10 }}>删除这个想法？</div>
              <p style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.65, marginBottom: 26 }}>所有分析报告将一并删除，无法恢复。</p>
              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={() => setShowDelete(false)} style={{ flex: 1, padding: '10px 0', borderRadius: 9, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text2)', fontSize: 13, cursor: 'pointer', fontFamily: 'var(--font-body)' }}>取消</button>
                <button onClick={handleDelete} style={{ flex: 1, padding: '10px 0', borderRadius: 9, border: 'none', background: 'var(--red)', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-body)' }}>确认删除</button>
              </div>
            </div>
          </div>
        )}

      </div>
    </>
  );
}

const topBtnSt: React.CSSProperties = {
  padding: '5px 12px', borderRadius: 6,
  background: 'transparent',
  border: '1px solid var(--border)',
  color: 'var(--muted)',
  fontSize: 11, cursor: 'pointer',
  fontFamily: 'var(--font-body)',
  transition: 'background .15s, color .15s',
};

const navBtnSt: React.CSSProperties = {
  fontSize: 11, color: 'var(--text2)',
  padding: '5px 10px', borderRadius: 6,
  border: '1px solid var(--border)',
  cursor: 'pointer', background: 'none',
  fontFamily: 'var(--font-body)',
  transition: 'all .15s',
};
