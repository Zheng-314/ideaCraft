'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { DOC_SCHEMA } from '@/lib/schemas/docs';
import { buildProductBrief, type ProductBriefData } from '@/lib/utils/decision-card';
import { DocReader } from '@/components/workspace/DocReader';
import type { DocState } from '@/store/workspace';

interface ProductConsoleProps {
  ideaId: string;
  ideaText: string;
  docStates: Record<string, DocState>;
}

// Pinwheel node colors are kept as raw hex because they are concatenated with
// alpha suffixes (e.g. `${color}50`) for SVG gradient stops and box-shadow tints.
// CSS variables can't be used inside template-string color expressions.
// These should track --accent2/--doc2/--doc3/--doc4 in app/globals.css.
const NODE_COLOR: Record<string, string> = {
  insight:  '#c4873a', // = var(--accent2)
  business: '#2563ab', // = var(--doc2)
  tech:     '#2d7a4f', // = var(--doc3)
  finance:  '#7c3acd', // = var(--doc4)
};

// Organic angles — slightly off 90° grid for a living, non-mechanical feel
const ANGLES_DEG = [-87, 7, 93, 187];

const CARD_W = 204;
const CARD_H = 72;
const HUB_R  = 62;

function shortTitle(text: string, words = 7) {
  const w = text.trim().split(/\s+/);
  return w.slice(0, words).join(' ') + (w.length > words ? '…' : '');
}

// Subtle bezier curve from hub to node (pinwheel curvature)
function curvePath(hx: number, hy: number, nx: number, ny: number): string {
  const mx = (hx + nx) / 2;
  const my = (hy + ny) / 2;
  const dx = nx - hx; const dy = ny - hy;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const px = (dy / len) * 18;
  const py = (-dx / len) * 18;
  return `M ${hx.toFixed(1)} ${hy.toFixed(1)} Q ${(mx + px).toFixed(1)} ${(my + py).toFixed(1)} ${nx.toFixed(1)} ${ny.toFixed(1)}`;
}

export function ProductConsole({ ideaId, ideaText, docStates }: ProductConsoleProps) {
  const router = useRouter();
  const canvasRef = useRef<HTMLDivElement>(null);
  const nameRef   = useRef<HTMLInputElement>(null);

  const [canvasSize, setCanvasSize]     = useState({ w: 0, h: 0 });
  const [activeDocId, setActiveDocId]   = useState<string | null>(null);
  const [hoveredDocId, setHoveredDocId] = useState<string | null>(null);
  const [renaming, setRenaming]         = useState(false);
  const [nameInput, setNameInput]       = useState('');
  const [currentTitle, setCurrentTitle] = useState<string | null>(null);
  const [showDelete, setShowDelete]     = useState(false);

  const doneCount  = Object.values(docStates).filter(d => d.status === 'done').length;
  const allDone    = doneCount === DOC_SCHEMA.length;
  const displayTitle = currentTitle || shortTitle(ideaText);
  const brief        = buildProductBrief(ideaText);
  const scoreColor   = brief.verdict === 'GO' ? '#2d7a4f' : brief.verdict === 'MAYBE' ? '#c96a1a' : '#be3a3a';

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setCanvasSize({ w: e.contentRect.width, h: e.contentRect.height })
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const ready = canvasSize.w > 0;

  // Panel width — content reading area
  const PANEL_W = Math.min(Math.round(canvasSize.w * 0.50), 660);

  // RADIUS — sized to fit comfortably when star shifts left
  const RADIUS = Math.min(
    Math.round((canvasSize.w - PANEL_W) / 2 - CARD_W / 2 - 28),
    Math.round(canvasSize.h * 0.34),
    210
  );

  // Hub center (in canvas coords, not shifted)
  const cx = canvasSize.w / 2;
  const cy = canvasSize.h / 2;

  // Star group shift: slides left to make room for content panel
  const STAR_SHIFT_X = activeDocId ? -(PANEL_W / 2) : 0;

  // Node positions relative to canvas (before shift — shift is applied via motion)
  const nodes = DOC_SCHEMA.map((doc, i) => {
    const rad = ANGLES_DEG[i] * (Math.PI / 180);
    return {
      ...doc,
      x: cx + Math.cos(rad) * RADIUS,
      y: cy + Math.sin(rad) * RADIUS,
      angle: ANGLES_DEG[i],
    };
  });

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
      const color   = NODE_COLOR[doc.id];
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
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = `${displayTitle}.html`; a.click();
    URL.revokeObjectURL(url);
  }, [docStates, displayTitle, ideaText]);

  const activeNode  = activeDocId ? nodes.find(n => n.id === activeDocId) : null;
  const activeState = activeDocId ? docStates[activeDocId] : null;

  return (
    <>
      <style>{`
        @keyframes spin { from{transform:rotate(0)} to{transform:rotate(360deg)} }
        @keyframes hub-breathe {
          0%,100%{box-shadow:0 2px 28px rgba(196,136,58,.13),0 8px 56px rgba(196,136,58,.05)}
          50%{box-shadow:0 4px 44px rgba(196,136,58,.24),0 12px 72px rgba(196,136,58,.1)}
        }
        .console-top-btn:hover{background:rgba(0,0,0,.06)!important;color:#2d2416!important}
      `}</style>

      <div style={{ width: '100vw', height: '100vh', background: '#f8f7f4', overflow: 'hidden', position: 'relative' }}>

        {/* ── Top bar ── */}
        <div style={{
          position: 'fixed', inset: '0 0 auto 0', height: 52, zIndex: 60,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 28px',
          background: 'rgba(248,247,244,.88)', backdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(0,0,0,.07)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <Link href="/library" style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#b0a488', textDecoration: 'none', letterSpacing: '.06em' }}>← 想法库</Link>
            <span style={{ color: 'rgba(0,0,0,.1)', fontSize: 16 }}>|</span>
            <Link href="/" style={{ fontFamily: 'var(--font-display)', fontSize: 15, color: '#4a4030', textDecoration: 'none' }}>
              Idea<span style={{ color: '#c4883a' }}>Lens</span>
            </Link>
          </div>

          <div style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)' }}>
            {renaming ? (
              <input ref={nameRef} value={nameInput}
                onChange={e => setNameInput(e.target.value)}
                onBlur={submitRename}
                onKeyDown={e => { if (e.key === 'Enter') submitRename(); if (e.key === 'Escape') setRenaming(false); }}
                style={{ background: 'transparent', border: 'none', outline: 'none', borderBottom: '1px solid rgba(196,136,58,.5)', color: '#1a1706', fontSize: 13, fontWeight: 600, textAlign: 'center', width: 340, padding: '2px 0', fontFamily: 'var(--font-body)' }}
              />
            ) : (
              <div onClick={startRename} title="点击重命名"
                style={{ fontSize: 13, fontWeight: 600, color: '#3a2e1a', cursor: 'text', maxWidth: 380, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {displayTitle}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#c0ae90', marginRight: 6 }}>{doneCount}/{DOC_SCHEMA.length}</span>
            <button className="console-top-btn" onClick={() => router.push(`/workspace/${ideaId}`)} style={topBtnSt}>◈ 文档视图</button>
            <button className="console-top-btn" onClick={handleExport} style={topBtnSt}>↓ 导出</button>
            <button className="console-top-btn" onClick={() => setShowDelete(true)} style={{ ...topBtnSt, color: 'rgba(180,60,60,.55)' }}>✕</button>
          </div>
        </div>

        {/* ── Canvas (full width, holds the star) ── */}
        <div
          ref={canvasRef}
          style={{ position: 'absolute', top: 52, inset: '52px 0 0 0' }}
        >
          {ready && (
            /* Star group — translates left when a doc is active */
            <motion.div
              animate={{ x: STAR_SHIFT_X }}
              transition={{ type: 'spring', stiffness: 260, damping: 34, mass: 1.1 }}
              style={{ position: 'absolute', inset: 0 }}
            >
              {/* Ambient glow behind hub */}
              <div style={{
                position: 'absolute',
                left: cx, top: cy,
                transform: 'translate(-50%,-50%)',
                width: RADIUS * 3.2, height: RADIUS * 3.2,
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(196,136,58,.055) 0%, rgba(196,136,58,.015) 40%, transparent 68%)',
                pointerEvents: 'none',
              }} />

              {/* Connection curves (SVG bezier) */}
              <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'visible' }}>
                <defs>
                  {nodes.map(n => (
                    <linearGradient key={n.id} id={`cg-${n.id}`} x1={cx} y1={cy} x2={n.x} y2={n.y} gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="rgba(196,136,58,0.40)" />
                      <stop offset="100%" stopColor={`${NODE_COLOR[n.id]}50`} />
                    </linearGradient>
                  ))}
                </defs>
                {nodes.map(n => {
                  const isActive = activeDocId === n.id;
                  const isHov    = hoveredDocId === n.id;
                  const path     = curvePath(cx, cy, n.x, n.y);
                  return (
                    <path key={n.id}
                      d={path}
                      fill="none"
                      stroke={isActive || isHov ? `url(#cg-${n.id})` : 'rgba(0,0,0,.07)'}
                      strokeWidth={isActive ? 1.4 : isHov ? 1.1 : 0.8}
                      style={{ transition: 'stroke .22s, stroke-width .22s' }}
                    />
                  );
                })}
              </svg>

              {/* Node cards */}
              {nodes.map((node) => {
                const color    = NODE_COLOR[node.id];
                const state    = docStates[node.id];
                const isDone   = state?.status === 'done';
                const isGen    = state?.status === 'generating';
                const isActive = activeDocId === node.id;
                const isHov    = hoveredDocId === node.id;
                const idx      = DOC_SCHEMA.findIndex(d => d.id === node.id);

                return (
                  <motion.div
                    key={node.id}
                    initial={{ opacity: 0, scale: 0.82 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 26, delay: idx * 0.08 + 0.15 }}
                    whileHover={isDone ? { scale: 1.03 } : {}}
                    onMouseEnter={() => setHoveredDocId(node.id)}
                    onMouseLeave={() => setHoveredDocId(null)}
                    onClick={() => isDone && setActiveDocId(isActive ? null : node.id)}
                    style={{
                      position: 'absolute',
                      left: node.x, top: node.y,
                      transform: 'translate(-50%,-50%)',
                      cursor: isDone ? 'pointer' : 'default',
                      zIndex: 10,
                    }}
                  >
                    <div style={{
                      width: CARD_W, height: CARD_H,
                      background: isActive ? '#fff' : '#fff',
                      borderRadius: 11,
                      borderTop:    isActive ? `1px solid ${color}45` : isHov ? `1px solid ${color}28` : '1px solid rgba(0,0,0,.08)',
                      borderRight:  isActive ? `1px solid ${color}45` : isHov ? `1px solid ${color}28` : '1px solid rgba(0,0,0,.08)',
                      borderBottom: isActive ? `1px solid ${color}45` : isHov ? `1px solid ${color}28` : '1px solid rgba(0,0,0,.08)',
                      borderLeft:   `3px solid ${isDone ? (isActive || isHov ? color : `${color}bb`) : 'rgba(0,0,0,.1)'}`,
                      boxShadow: isActive
                        ? `0 4px 32px ${color}1a, 0 1px 0 rgba(255,255,255,.95) inset`
                        : isHov
                        ? `0 6px 24px rgba(0,0,0,.1), 0 1px 0 rgba(255,255,255,.9) inset`
                        : `0 2px 10px rgba(0,0,0,.055), 0 1px 0 rgba(255,255,255,.85) inset`,
                      display: 'flex', alignItems: 'center',
                      padding: '0 15px 0 14px', gap: 11,
                      transition: 'border-color .22s, box-shadow .22s',
                    }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: isDone ? `${color}95` : '#ccc0b4', letterSpacing: '.12em', marginBottom: 5, textTransform: 'uppercase' }}>
                          {node.num}
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: isDone ? '#1e1810' : '#c8bfb4', marginBottom: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {node.title}
                        </div>
                        <div style={{ fontSize: 10, color: '#b8ae9f', fontFamily: 'var(--font-mono)', letterSpacing: '.02em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {node.subtitle}
                        </div>
                      </div>
                      {isGen ? (
                        <div style={{ width: 13, height: 13, border: `2px solid ${color}28`, borderTopColor: color, borderRadius: '50%', animation: 'spin .9s linear infinite', flexShrink: 0 }} />
                      ) : (
                        <div style={{
                          width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
                          background: isDone ? color : '#e0d8d0',
                          boxShadow: isDone ? `0 0 7px ${color}70` : 'none',
                          transition: 'background .3s, box-shadow .3s',
                        }} />
                      )}
                    </div>
                  </motion.div>
                );
              })}

              {/* Center hub */}
              <motion.div
                initial={{ opacity: 0, scale: 0.65 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 220, damping: 22 }}
                style={{
                  position: 'absolute',
                  left: cx, top: cy,
                  transform: 'translate(-50%,-50%)',
                  width: HUB_R * 2, height: HUB_R * 2,
                  borderRadius: '50%',
                  background: 'linear-gradient(145deg, #ffffff, #f8f6f2)',
                  border: `1.5px solid rgba(196,136,58,${allDone ? '.42' : '.18'})`,
                  animation: allDone ? 'hub-breathe 3.5s ease-in-out infinite' : 'none',
                  boxShadow: '0 4px 28px rgba(196,136,58,.11), 0 1px 0 rgba(255,255,255,.95) inset',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  zIndex: 20, gap: 5,
                }}
              >
                <span style={{ fontFamily: 'var(--font-display)', fontSize: 32, color: '#1e1810', lineHeight: 1, letterSpacing: '-1px' }}>
                  {brief.score}
                </span>
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: 8, letterSpacing: '.1em', textTransform: 'uppercase',
                  color: scoreColor, background: `${scoreColor}14`,
                  padding: '2px 8px', borderRadius: 20,
                }}>
                  {brief.verdict === 'GO' ? '值得做' : brief.verdict === 'MAYBE' ? '谨慎推进' : '重新聚焦'}
                </span>
              </motion.div>
            </motion.div>
          )}
        </div>

        {/* ── Content panel — slides in from right, main reading area ── */}
        <AnimatePresence>
          {activeDocId && activeState?.content && activeNode && (
            <motion.div
              key={activeDocId}
              initial={{ x: PANEL_W + 40, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: PANEL_W + 40, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 34, mass: 1.0 }}
              style={{
                position: 'fixed', top: 52, right: 0, bottom: 0,
                width: PANEL_W,
                background: '#ffffff',
                borderLeft: `1px solid rgba(0,0,0,.07)`,
                boxShadow: '-8px 0 48px rgba(0,0,0,.07)',
                zIndex: 40,
                display: 'flex', flexDirection: 'column',
              }}
            >
              {/* Panel header */}
              <div style={{
                padding: '28px 36px 20px',
                borderBottom: '1px solid rgba(0,0,0,.06)',
                flexShrink: 0,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                  {/* Doc color + num */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: NODE_COLOR[activeDocId], boxShadow: `0 0 8px ${NODE_COLOR[activeDocId]}70` }} />
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#b8a888', letterSpacing: '.1em', textTransform: 'uppercase' }}>
                      {activeNode.num}
                    </span>
                  </div>
                  {/* Close */}
                  <button
                    onClick={() => setActiveDocId(null)}
                    style={{ background: 'none', border: '1px solid rgba(0,0,0,.09)', cursor: 'pointer', color: '#b8a888', fontSize: 14, lineHeight: 1, padding: '5px 9px', borderRadius: 6, fontFamily: 'inherit', transition: 'all .15s' }}
                    onMouseEnter={e => { const el = e.currentTarget; el.style.background = 'rgba(0,0,0,.05)'; el.style.color = '#5a4a2a'; }}
                    onMouseLeave={e => { const el = e.currentTarget; el.style.background = 'none'; el.style.color = '#b8a888'; }}
                  >
                    esc ×
                  </button>
                </div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, color: '#1a1408', fontWeight: 400, margin: '0 0 6px', letterSpacing: '-0.4px', lineHeight: 1.2 }}>
                  {activeNode.title}
                </h2>
                <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#c0ae90', margin: 0, letterSpacing: '.04em' }}>
                  {activeNode.subtitle}
                </p>
              </div>

              {/* Scrollable content */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '28px 36px 64px' }}>
                <style>{`
                  .console-reader h3{font-size:15px;font-weight:600;color:#1a1408;margin:28px 0 10px;border-bottom:1px solid #ede8e0;padding-bottom:7px}
                  .console-reader h4{font-size:12px;font-weight:600;color:#6b5e44;text-transform:uppercase;letter-spacing:.06em;margin:20px 0 7px}
                  .console-reader p{font-size:14px;color:#4a4030;line-height:1.78;margin:0 0 14px}
                  .console-reader ul,.console-reader ol{font-size:14px;color:#4a4030;line-height:1.75;padding-left:20px;margin:0 0 14px}
                  .console-reader li{margin-bottom:5px}
                  .console-reader table{width:100%;border-collapse:collapse;margin:14px 0;font-size:13px}
                  .console-reader th{color:#8b7a5a;font-size:10px;text-transform:uppercase;letter-spacing:.06em;padding:8px 12px;text-align:left;border-bottom:2px solid #ede8e0;font-weight:600;background:#faf8f5}
                  .console-reader td{color:#4a4030;padding:8px 12px;border-bottom:1px solid #f0ebe4;font-size:13px}
                  .console-reader tr:hover td{background:#faf8f5}
                  .console-reader .highlight{background:rgba(196,136,58,.07);border-left:3px solid rgba(196,136,58,.5);padding:12px 16px;margin:14px 0;border-radius:0 7px 7px 0;font-size:13.5px;color:#4a3820;line-height:1.7}
                  .console-reader .tag{display:inline-block;background:#f2ede6;border-radius:5px;padding:2px 8px;font-size:12px;margin:2px;color:#7a6a50}
                  .console-reader .risk-badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:600}
                  .console-reader .risk-high{background:#fee2e2;color:#c53030}
                  .console-reader .risk-med{background:#fef3c7;color:#b45309}
                  .console-reader .risk-low{background:#dcfce7;color:#166534}
                `}</style>
                <div className="console-reader">
                  {activeDocId === 'overview' ? (
                    <OverviewBrief content={activeState.content} />
                  ) : (
                    <DocReader content={activeState.content} />
                  )}
                </div>
              </div>

              {/* Panel footer — prev/next navigation */}
              <div style={{
                padding: '14px 36px',
                borderTop: '1px solid rgba(0,0,0,.06)',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                flexShrink: 0,
              }}>
                {(() => {
                  const idx = DOC_SCHEMA.findIndex(d => d.id === activeDocId);
                  const prev = idx > 0 ? DOC_SCHEMA[idx - 1] : null;
                  const next = idx < DOC_SCHEMA.length - 1 ? DOC_SCHEMA[idx + 1] : null;
                  return (
                    <>
                      <button
                        onClick={() => prev && setActiveDocId(prev.id)}
                        disabled={!prev}
                        style={{ ...navBtnSt, opacity: prev ? 1 : 0.3 }}
                      >
                        ← {prev ? prev.title : ''}
                      </button>
                      <button
                        onClick={() => next && setActiveDocId(next.id)}
                        disabled={!next}
                        style={{ ...navBtnSt, opacity: next ? 1 : 0.3 }}
                      >
                        {next ? next.title : '已是最后一份'} →
                      </button>
                    </>
                  );
                })()}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Delete modal ── */}
        <AnimatePresence>
          {showDelete && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,.28)', backdropFilter: 'blur(8px)' }}>
              <motion.div
                initial={{ scale: .93, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: .93, opacity: 0 }}
                transition={{ type: 'spring', damping: 28, stiffness: 360 }}
                style={{ background: '#ffffff', border: '1px solid rgba(0,0,0,.08)', borderRadius: 18, padding: '36px 40px', width: 360, textAlign: 'center', boxShadow: '0 12px 72px rgba(0,0,0,.13)' }}
              >
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: '#1a1408', marginBottom: 10 }}>删除这个想法？</div>
                <p style={{ fontSize: 13, color: '#8b7a5a', lineHeight: 1.65, marginBottom: 26 }}>所有分析报告将一并删除，无法恢复。</p>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button onClick={() => setShowDelete(false)} style={{ flex: 1, padding: '10px 0', borderRadius: 9, border: '1px solid rgba(0,0,0,.1)', background: 'transparent', color: '#6b5a40', fontSize: 13, cursor: 'pointer' }}>取消</button>
                  <button onClick={handleDelete} style={{ flex: 1, padding: '10px 0', borderRadius: 9, border: 'none', background: '#7f1d1d', color: '#fca5a5', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>确认删除</button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </>
  );
}

// ── Overview Brief (parses AI JSON into styled view) ────────────────────────────

function parseOverview(content: string): ProductBriefData | null {
  try {
    const cleaned = content.replace(/```json|```/g, '').trim();
    const data = JSON.parse(cleaned);
    if (data.score && data.verdict && data.summaryLine) return data;
    return null;
  } catch {
    return null;
  }
}

function OverviewBrief({ content }: { content: string }) {
  const brief = parseOverview(content);
  if (!brief) return <DocReader content={content} />;

  const vc = brief.verdict === 'GO' ? '#2d7a4f' : brief.verdict === 'MAYBE' ? '#c96a1a' : '#be3a3a';
  const sigColor = { positive: '#2d7a4f', neutral: '#c96a1a', concern: '#be3a3a' } as const;
  const circ = 2 * Math.PI * 34;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Score + verdict */}
      <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
        <div style={{ position: 'relative', width: 76, height: 76, flexShrink: 0 }}>
          <svg viewBox="0 0 72 72" style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}>
            <circle cx="36" cy="36" r="30" fill="none" stroke="#ede8e0" strokeWidth="5" />
            <circle cx="36" cy="36" r="30" fill="none" stroke={vc} strokeWidth="5"
              strokeDasharray={`${circ * brief.score / 100} ${circ}`} strokeLinecap="round" />
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: '#1a1408', lineHeight: 1 }}>{brief.score}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: '#b8ae9f', marginTop: 1 }}>分</span>
          </div>
        </div>
        <div style={{ flex: 1 }}>
          <span style={{
            display: 'inline-block', marginBottom: 8,
            fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, letterSpacing: '.05em',
            color: vc, background: `${vc}16`, padding: '3px 10px', borderRadius: 20,
          }}>
            {brief.verdict === 'GO' ? '✓ 值得做' : brief.verdict === 'MAYBE' ? '~ 谨慎推进' : '✕ 需重新聚焦'}
          </span>
          <p style={{ fontSize: 14, color: '#1a1408', lineHeight: 1.7, margin: '0 0 6px', fontWeight: 500 }}>
            {brief.summaryLine}
          </p>
          <p style={{ fontSize: 12.5, color: '#6b5e44', lineHeight: 1.65, margin: 0 }}>
            {brief.verdictReason}
          </p>
        </div>
      </div>

      {/* Highlights */}
      {brief.highlights?.length > 0 && (
        <div style={{ padding: '16px 18px', background: 'rgba(45,122,79,.05)', border: '1px solid rgba(45,122,79,.15)', borderRadius: 10 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: '#2d7a4f', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 10, fontWeight: 700 }}>最大的机会</div>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {brief.highlights.map((h, i) => (
              <li key={i} style={{ display: 'flex', gap: 8, fontSize: 13, color: '#4a4030', lineHeight: 1.65 }}>
                <span style={{ color: '#2d7a4f', fontWeight: 700, flexShrink: 0 }}>{i + 1}.</span>{h}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Risks */}
      {brief.risks?.length > 0 && (
        <div style={{ padding: '16px 18px', background: 'rgba(190,58,58,.04)', border: '1px solid rgba(190,58,58,.13)', borderRadius: 10 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: '#be3a3a', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 10, fontWeight: 700 }}>最大的挑战</div>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {brief.risks.map((r, i) => (
              <li key={i} style={{ display: 'flex', gap: 8, fontSize: 13, color: '#4a4030', lineHeight: 1.65 }}>
                <span style={{ color: '#be3a3a', fontWeight: 700, flexShrink: 0 }}>{i + 1}.</span>{r}
              </li>
            ))}
          </ul>
          {brief.firstAction && (
            <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(190,58,58,.12)' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: '#c4883a', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 6 }}>现在就该做的</div>
              <p style={{ fontSize: 13, color: '#4a4030', lineHeight: 1.7, margin: 0, fontWeight: 500 }}>{brief.firstAction}</p>
            </div>
          )}
        </div>
      )}

      {/* Dimensions */}
      {brief.dimensions?.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {brief.dimensions.map((d) => {
            const c = sigColor[d.signal];
            return (
              <div key={d.num} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '10px 14px', borderRadius: 8, background: '#faf8f5', border: '1px solid rgba(0,0,0,.05)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, minWidth: 68 }}>
                  <div style={{ width: 5, height: 5, borderRadius: '50%', flexShrink: 0, background: c }} />
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: c, letterSpacing: '.08em', textTransform: 'uppercase', fontWeight: 700 }}>{d.title}</span>
                </div>
                <p style={{ fontSize: 12.5, color: '#6b5e44', lineHeight: 1.6, margin: 0 }}>{d.assessment}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const topBtnSt: React.CSSProperties = {
  padding: '5px 12px', borderRadius: 6,
  background: 'transparent',
  border: '1px solid rgba(0,0,0,.1)',
  color: '#9a8a6a',
  fontSize: 11, cursor: 'pointer',
  fontFamily: 'var(--font-body)',
  transition: 'background .15s, color .15s',
};

const navBtnSt: React.CSSProperties = {
  fontSize: 12, color: '#8b7a5a',
  padding: '6px 12px', borderRadius: 6,
  border: '1px solid rgba(0,0,0,.09)',
  cursor: 'pointer', background: 'none',
  fontFamily: 'var(--font-body)',
  transition: 'all .15s',
};
