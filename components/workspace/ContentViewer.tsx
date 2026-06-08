'use client';

import { useMemo, useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { DOC_SCHEMA } from '@/lib/schemas/docs';
// import { DocReader } from './DocReader';
import { EditableDocReader } from './EditableDocReader';
import { BetaTools } from './BetaTools';
import { buildProductBrief, type ProductBriefData, type AIBriefData } from '@/lib/utils/decision-card';
import { ExportToolbar } from './ExportToolbar';
import { QuotaGate } from './QuotaGate';
import { useWorkspaceStore } from '@/store/workspace';

interface ContentViewerProps {
  ideaText: string;
  activeDocId: string | null;
  docStates: Record<string, { status: string; content: string | null; errorMsg: string | null }>;
  isComplete?: boolean;
  isAnonymous?: boolean;
  hasQuota?: boolean;
  onSelectDoc: (id: string) => void;
  onRetry?: (docId: string) => void;
}

const SPRING = { type: 'spring', stiffness: 280, damping: 28, mass: 0.9 } as const;

const SIG_COLOR = { positive: '#2d7a4f', neutral: '#c96a1a', concern: '#be3a3a' } as const;

export function ContentViewer({ ideaText, activeDocId, docStates, isComplete, isAnonymous, hasQuota = true, onSelectDoc, onRetry }: ContentViewerProps) {
  const editedDocs = useWorkspaceStore((s) => s.editedDocs);
  const setEditedDoc = useWorkspaceStore((s) => s.setEditedDoc);
  const activeDoc = activeDocId ? DOC_SCHEMA.find((d) => d.id === activeDocId) : null;
  const isOverview = activeDocId === 'overview';

  const docIndex = activeDoc ? DOC_SCHEMA.findIndex((d) => d.id === activeDocId) : -1;
  const prevDoc = docIndex > 0 ? DOC_SCHEMA[docIndex - 1] : null;
  const nextDoc = docIndex < DOC_SCHEMA.length - 1 ? DOC_SCHEMA[docIndex + 1] : null;

  // Parse AI-generated overview data
  const aiBriefData = useMemo<AIBriefData | null>(() => {
    if (!isOverview || docStates.overview?.status !== 'done' || !docStates.overview?.content) return null;
    try {
      const cleaned = docStates.overview.content.replace(/```json|```/g, '').trim();
      const data = JSON.parse(cleaned);
      if (data.score && data.verdict && data.summaryLine) return data;
      return null;
    } catch {
      return null;
    }
  }, [isOverview, docStates.overview?.status, docStates.overview?.content]);

  return (
    <div style={{ flex: 1, overflow: 'hidden', perspective: 1200, perspectiveOrigin: '50% 40%', position: 'relative' }}>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeDocId ?? 'empty'}
          initial={{ rotateX: 8, y: 16, scale: 0.98, opacity: 0 }}
          animate={{ rotateX: 0, y: 0, scale: 1, opacity: 1 }}
          exit={{ rotateX: -12, y: -24, scale: 0.97, opacity: 0 }}
          transition={SPRING}
          style={{ position: 'absolute', inset: 0, overflowY: 'auto', transformStyle: 'preserve-3d', willChange: 'transform' }}
        >
          {!activeDocId && !Object.entries(docStates).some(([, s]) => s.status === 'generating') && <EmptyState />}
          {!activeDocId && Object.entries(docStates).some(([, s]) => s.status === 'generating') && <ImmersiveLoading docStates={docStates} ideaText={ideaText} />}

          {/* ── 任意文档：生成中 ── */}
          {activeDoc && docStates[activeDoc.id]?.status === 'generating' && (
            <DocGeneratingState doc={activeDoc} />
          )}

          {/* ── 无选中文档但有文档在生成 ── */}
          {!activeDocId && Object.entries(docStates).some(([, s]) => s.status === 'generating') && (
            <WaitingState docStates={docStates} />
          )}

          {/* ── 总览页：内容 ── */}
          {isOverview && docStates.overview?.status === 'done' && (
            <div style={{ padding: '40px 48px 80px', maxWidth: 760 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--accent)' }} />
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', letterSpacing: '0.08em' }}>
                  文档 00
                </span>
              </div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32, letterSpacing: '-0.5px', marginBottom: 28 }}>
                产品总览
              </h1>
              <ProductBrief ideaText={ideaText} aiData={aiBriefData} />

              {/* Pro tools upsell — shown only after generation completes */}
              {isComplete && (
                <div style={{ marginTop: 32 }}>
                  <BetaTools ideaText={ideaText} />
                </div>
              )}

              <nav style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--border)' }}>
                <button onClick={() => onSelectDoc('insight')} style={navBtnStyle}>
                  深入阅读报告 →
                </button>
              </nav>
            </div>
          )}

          {/* ── 错误状态 ── */}
          {activeDoc && docStates[activeDoc.id]?.status === 'error' && (
            <div style={{ padding: '40px 48px 80px', maxWidth: 760 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#be3a3a' }} />
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', letterSpacing: '0.08em' }}>
                  报告 {activeDoc.num}
                </span>
              </div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32, letterSpacing: '-0.5px', marginBottom: 8 }}>
                {activeDoc.title}
              </h1>
              <div style={{ padding: 20, background: 'rgba(190,58,58,0.06)', borderRadius: 8, border: '1px solid rgba(190,58,58,0.2)', marginTop: 20 }}>
                <p style={{ fontSize: 14, color: 'var(--red)', marginBottom: 12 }}>
                  {docStates[activeDoc.id].errorMsg || '生成失败，请重试'}
                </p>
                {onRetry && (
                  <button onClick={() => onRetry(activeDoc.id)} style={{
                    padding: '8px 20px', background: 'var(--accent)', color: '#000',
                    borderRadius: 6, fontSize: 13, fontWeight: 600, border: 'none', cursor: 'pointer',
                    fontFamily: 'var(--font-body)',
                  }}>
                    重新生成
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ── 报告文档页 ── */}
          {!isOverview && activeDoc && docStates[activeDoc.id]?.status === 'done' && docStates[activeDoc.id]?.content && (
            <div style={{ padding: '40px 48px 80px', maxWidth: 760 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: activeDoc.color }} />
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', letterSpacing: '0.08em' }}>
                  报告 {activeDoc.num}
                </span>
              </div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32, letterSpacing: '-0.5px', marginBottom: 8 }}>
                {activeDoc.title}
              </h1>
              <p style={{ fontSize: 14, color: 'var(--text2)', marginBottom: 36, lineHeight: 1.6 }}>
                {activeDoc.subtitle}
              </p>
              <QuotaGate isLocked={!!isAnonymous || !hasQuota} lockReason={isAnonymous ? 'anonymous' : 'quota'}>
                <EditableDocReader
                  content={docStates[activeDoc.id].content!}
                  editedContent={editedDocs[activeDoc.id]}
                  onSave={(newContent) => setEditedDoc(activeDoc.id, newContent)}
                />
              </QuotaGate>
              <nav style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 44, paddingTop: 24, borderTop: '1px solid var(--border)' }}>
                <button
                  onClick={() => prevDoc ? onSelectDoc(prevDoc.id) : onSelectDoc('overview')}
                  style={navBtnStyle}
                >
                  ← {prevDoc ? prevDoc.title : '返回总览'}
                </button>
                {nextDoc ? (
                  <button onClick={() => onSelectDoc(nextDoc.id)} style={navBtnStyle}>
                    {nextDoc.title} →
                  </button>
                ) : (
                  <span style={{ fontSize: 12, color: 'var(--muted)' }}>已是最后一份报告</span>
                )}
              </nav>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
      {isComplete && <ExportToolbar docStates={docStates} editedDocs={editedDocs} ideaText={ideaText} />}
    </div>
  );
}

const navBtnStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 7,
  fontSize: 12, color: 'var(--text2)',
  padding: '7px 13px', borderRadius: 5,
  border: '1px solid var(--border2)',
  cursor: 'pointer', background: 'none',
  fontFamily: 'var(--font-body)', transition: 'all 0.18s',
};

function EmptyState() {
  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
      <div style={{ fontSize: 32, color: 'var(--border2)', fontFamily: 'var(--font-display)' }}>◎</div>
      <p style={{ fontSize: 13, color: 'var(--muted)' }}>报告生成后点击左侧列表查看</p>
    </div>
  );
}

function ImmersiveLoading({ docStates, ideaText }: { docStates: Record<string, { status: string }>; ideaText: string }) {
  const [msgIdx, setMsgIdx] = useState(0);
  const [visible, setVisible] = useState(true);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setVisible(false);
      setTimeout(() => { setMsgIdx(i => (i + 1) % ENCOURAGE_MSGS.length); setVisible(true); }, 400);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const doneDocs = Object.entries(docStates).filter(([, s]) => s.status === 'done');
  const genDocs = Object.entries(docStates).filter(([, s]) => s.status === 'generating');
  const genDoc = genDocs[0];
  const genDocInfo = genDoc ? DOC_SCHEMA.find(d => d.id === genDoc[0]) : null;
  const doneCount = doneDocs.length;
  const total = DOC_SCHEMA.length;

  return (
    <div style={{
      height: '100%', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: 28, padding: 40,
    }}>
      {/* Orbiting rings */}
      <div style={{ position: 'relative', width: 100, height: 100 }}>
        {/* Outer ring */}
        <div style={{
          position: 'absolute', inset: 0,
          border: '2px solid var(--border)',
          borderTopColor: 'var(--accent)',
          borderRadius: '50%',
          animation: 'spin-ring 2s linear infinite',
        }} />
        {/* Middle ring */}
        <div style={{
          position: 'absolute', inset: 12,
          border: '1.5px solid transparent',
          borderRightColor: 'var(--accent)',
          borderRadius: '50%',
          animation: 'spin-ring 3s linear infinite reverse',
          opacity: 0.7,
        }} />
        {/* Inner ring */}
        <div style={{
          position: 'absolute', inset: 24,
          border: '1.5px solid transparent',
          borderBottomColor: 'var(--accent)',
          borderRadius: '50%',
          animation: 'spin-ring 1.5s linear infinite',
          opacity: 0.5,
        }} />
        {/* Center pulse */}
        <div style={{
          position: 'absolute', top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 10, height: 10, borderRadius: '50%',
          background: 'var(--accent)',
          animation: 'pulse-dot 1.5s ease-in-out infinite',
          boxShadow: '0 0 16px var(--accent), 0 0 32px rgba(168,114,42,.2)',
        }} />
        {/* Orbiting dots */}
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            position: 'absolute', width: 5, height: 5, borderRadius: '50%',
            background: 'var(--accent)', opacity: 0.6,
            top: '50%', left: '50%',
            animation: `orbit-${i} ${2.5 + i * 0.8}s linear infinite`,
          }} />
        ))}
      </div>

      {/* Progress step indicators */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        {DOC_SCHEMA.map((doc, i) => {
          const state = docStates[doc.id]?.status;
          const isDone = state === 'done';
          const isGen = state === 'generating';
          return (
            <div key={doc.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {i > 0 && (
                <div style={{
                  width: 16, height: 1,
                  background: i <= doneCount ? 'var(--accent)' : 'var(--border)',
                  transition: 'background 0.5s',
                }} />
              )}
              <div style={{
                width: 8, height: 8, borderRadius: '50%',
                background: isDone ? 'var(--accent)' : isGen ? 'var(--accent)' : 'var(--border2)',
                animation: isGen ? 'pulse-dot 1.2s ease-in-out infinite' : undefined,
                transition: 'background 0.3s',
                boxShadow: isGen ? '0 0 8px var(--accent)' : undefined,
              }} />
            </div>
          );
        })}
      </div>

      {/* Current doc being generated */}
      {genDocInfo && (
        <div style={{
          fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent)',
          letterSpacing: '.1em', textTransform: 'uppercase',
        }}>
          正在生成：{genDocInfo.title}
        </div>
      )}

      {/* Encouraging message */}
      <p style={{
        fontSize: 15, color: 'var(--text)', lineHeight: 1.7, textAlign: 'center',
        maxWidth: 400, fontWeight: 500,
        opacity: visible ? 1 : 0, transition: 'opacity 0.4s ease',
        minHeight: 30,
      }}>
        {ENCOURAGE_MSGS[msgIdx]}
      </p>

      {/* Idea preview */}
      <p style={{
        fontSize: 11, color: 'var(--muted)', maxWidth: 380,
        textAlign: 'center', lineHeight: 1.6,
        display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
        fontFamily: 'var(--font-mono)', letterSpacing: '.02em',
      }}>
        &ldquo;{ideaText.trim().slice(0, 100)}{ideaText.trim().length > 100 ? '...' : ''}&rdquo;
      </p>

      {/* Elapsed time */}
      <span style={{
        fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--muted)',
        letterSpacing: '.06em',
      }}>
        已用时 {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}
      </span>

      <style>{`
        @keyframes orbit-0 { from { transform: rotate(0deg) translateX(42px) rotate(0deg); } to { transform: rotate(360deg) translateX(42px) rotate(-360deg); } }
        @keyframes orbit-1 { from { transform: rotate(120deg) translateX(36px) rotate(-120deg); } to { transform: rotate(480deg) translateX(36px) rotate(-480deg); } }
        @keyframes orbit-2 { from { transform: rotate(240deg) translateX(48px) rotate(-240deg); } to { transform: rotate(600deg) translateX(48px) rotate(-600deg); } }
      `}</style>
    </div>
  );
}

// ── Product Brief ─────────────────────────────────────────────────────────────

function ProductBrief({ ideaText, aiData }: { ideaText: string; aiData: AIBriefData | null }) {
  const brief = aiData ?? buildProductBrief(ideaText);
  const scoreColor = brief.verdict === 'GO' ? '#2d7a4f' : brief.verdict === 'MAYBE' ? '#c96a1a' : '#be3a3a';
  const circ = 2 * Math.PI * 34;

  return (
    <div style={{ marginBottom: 32, display: 'flex', flexDirection: 'column', gap: 12 }}>

      {/* ── 板块一：一句话结论 ── */}
      <BriefSection label="一句话结论" labelColor="var(--text2)">
        <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
          <div style={{ position: 'relative', width: 72, height: 72, flexShrink: 0 }}>
            <svg viewBox="0 0 72 72" style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}>
              <circle cx="36" cy="36" r="30" fill="none" stroke="var(--border)" strokeWidth="5" />
              <circle cx="36" cy="36" r="30" fill="none" stroke={scoreColor} strokeWidth="5"
                strokeDasharray={`${circ * brief.score / 100} ${circ}`} strokeLinecap="round" />
            </svg>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 19, color: 'var(--text)', lineHeight: 1 }}>{brief.score}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--muted)', marginTop: 1 }}>分</span>
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <span style={{
              display: 'inline-block', marginBottom: 8,
              fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, letterSpacing: '.05em',
              color: scoreColor, background: `${scoreColor}16`, padding: '3px 10px', borderRadius: 20,
            }}>
              {brief.verdict === 'GO' ? '✓ 值得做' : brief.verdict === 'MAYBE' ? '~ 谨慎推进' : '✕ 需重新聚焦'}
            </span>
            <p style={{ fontSize: 14, color: 'var(--text)', lineHeight: 1.7, margin: '0 0 6px', fontWeight: 500 }}>
              {brief.summaryLine}
            </p>
            <p style={{ fontSize: 12.5, color: 'var(--text2)', lineHeight: 1.65, margin: 0 }}>
              {brief.verdictReason}
            </p>
          </div>
        </div>
      </BriefSection>

      {/* ── 板块二：最大的机会 ── */}
      <BriefSection label="最大的机会" labelColor="#2d7a4f" accent="rgba(45,122,79,.08)" border="rgba(45,122,79,.2)">
        <p style={{ fontSize: 12, color: '#2d7a4f', margin: '0 0 12px', fontStyle: 'italic' }}>为什么你能成</p>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {brief.highlights.map((h, i) => (
            <li key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <span style={{ color: '#2d7a4f', fontWeight: 700, flexShrink: 0, lineHeight: '1.65', fontSize: 13 }}>{i + 1}.</span>
              <span style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.65 }}>{h}</span>
            </li>
          ))}
        </ul>
      </BriefSection>

      {/* ── 板块三：最大的挑战 ── */}
      <BriefSection label="最大的挑战" labelColor="#be3a3a" accent="rgba(190,58,58,.05)" border="rgba(190,58,58,.18)">
        <p style={{ fontSize: 12, color: '#be3a3a', margin: '0 0 12px', fontStyle: 'italic' }}>不解决这些，产品就会死</p>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {brief.risks.map((r, i) => (
            <li key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <span style={{ color: '#be3a3a', fontWeight: 700, flexShrink: 0, lineHeight: '1.65', fontSize: 13 }}>{i + 1}.</span>
              <span style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.65 }}>{r}</span>
            </li>
          ))}
        </ul>
        <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid rgba(190,58,58,.15)' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--accent)', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: 7 }}>
            现在就该做的
          </div>
          <p style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.7, margin: 0, fontWeight: 500 }}>
            {brief.firstAction}
          </p>
        </div>
      </BriefSection>

      {/* ── 板块四：维度评估 ── */}
      <BriefSection label="维度评估" labelColor="var(--text2)">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {brief.dimensions.map((d) => {
            const c = SIG_COLOR[d.signal];
            return (
              <div key={d.num} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '10px 14px', borderRadius: 8, background: 'var(--bg)', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, minWidth: 72 }}>
                  <div style={{ width: 5, height: 5, borderRadius: '50%', flexShrink: 0, background: c }} />
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: c, letterSpacing: '.08em', textTransform: 'uppercase', fontWeight: 700 }}>
                    {d.title}
                  </span>
                </div>
                <p style={{ fontSize: 12.5, color: 'var(--text2)', lineHeight: 1.6, margin: 0 }}>{d.assessment}</p>
              </div>
            );
          })}
        </div>
      </BriefSection>

    </div>
  );
}

function BriefSection({ label, labelColor, accent, border, children }: {
  label: string; labelColor: string; accent?: string; border?: string; children: React.ReactNode;
}) {
  return (
    <div style={{ padding: '20px 22px', background: accent ?? 'var(--surface)', border: `1px solid ${border ?? 'var(--border)'}`, borderRadius: 12 }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, fontWeight: 700, color: labelColor, letterSpacing: '.12em', textTransform: 'uppercase', marginBottom: 14 }}>
        {label}
      </div>
      {children}
    </div>
  );
}

// ── Generating States ──────────────────────────────────────────────────────────

const DOC_TIPS: Record<string, string[]> = {
  overview: ['正在评估产品核心价值...', 'AI 正在给你的想法打分...', '分析需求匹配度中...'],
  insight: ['正在深入分析用户需求...', '挖掘市场机会中...', '评估需求真实性...'],
  business: ['正在拆解商业模式...', '分析竞品格局中...', '评估盈利路径...'],
  tech: ['正在设计技术架构...', '评估技术可行性中...', '规划实现路径...'],
  finance: ['正在计算营收预测...', '构建财务模型中...', '评估盈亏平衡点...'],
};

// Engaging messages for the main loading state
const ENCOURAGE_MSGS = [
  '每一个好产品，都从一个想法开始...',
  '你的想法很有潜力，AI 正在认真分析',
  '好想法值得被认真对待，我们正在深挖每个细节',
  'AI 正在同时调用多个专家视角评估你的产品',
  '市场分析、用户洞察、技术架构、财务模型 — 同步进行中',
  '再给 AI 一点时间，它在帮你做专业的可行性判断',
  '深度分析正在进行，比你自己调研 3 天还全面',
  '马上就好，你的产品分析报告正在生成中...',
  '独立开发者最缺的是方向感，这份报告就是你的指南针',
  '我们在帮你发现别人看不到的机会和风险',
];

function RotatingTips({ docId, color }: { docId: string; color: string }) {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const tips = DOC_TIPS[docId] || ['AI 正在深度分析中...'];

  useEffect(() => {
    const interval = setInterval(() => {
      setVisible(false);
      setTimeout(() => { setIndex(i => (i + 1) % tips.length); setVisible(true); }, 300);
    }, 2200);
    return () => clearInterval(interval);
  }, [tips.length]);

  return (
    <p style={{
      fontSize: 13, color: 'var(--text2)', lineHeight: 1.6, textAlign: 'center',
      opacity: visible ? 1 : 0, transition: 'opacity 0.3s ease', minHeight: 24,
    }}>
      {tips[index]}
    </p>
  );
}

function DocGeneratingState({ doc }: { doc: { id: string; num: string; title: string; color: string } }) {
  return (
    <div style={{ padding: '40px 48px 80px', maxWidth: 760 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
        <div style={{ width: 10, height: 10, borderRadius: '50%', background: doc.color, animation: 'pulse-dot 1.5s ease-in-out infinite' }} />
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', letterSpacing: '0.08em' }}>
          报告 {doc.num}
        </span>
      </div>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32, letterSpacing: '-0.5px', marginBottom: 28 }}>
        {doc.title}
      </h1>

      {/* Cool animated loading */}
      <div style={{ padding: 48, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
        {/* Triple ring spinner */}
        <div style={{ position: 'relative', width: 64, height: 64 }}>
          <div style={{
            position: 'absolute', inset: 0,
            border: '2px solid var(--border)',
            borderTopColor: doc.color,
            borderRadius: '50%', animation: 'spin-ring 1s linear infinite',
          }} />
          <div style={{
            position: 'absolute', inset: 8,
            border: '1.5px solid transparent',
            borderBottomColor: doc.color,
            borderRadius: '50%', animation: 'spin-ring 1.4s linear infinite reverse',
          }} />
          <div style={{
            position: 'absolute', inset: 16,
            border: '1.5px solid transparent',
            borderRightColor: doc.color,
            borderRadius: '50%', animation: 'spin-ring 1.8s linear infinite',
            opacity: 0.5,
          }} />
          <div style={{
            position: 'absolute', top: '50%', left: '50%',
            transform: 'translate(-50%, -50%)',
            width: 6, height: 6, borderRadius: '50%',
            background: doc.color,
            animation: 'pulse-dot 1.5s ease-in-out infinite',
          }} />
        </div>

        <RotatingTips docId={doc.id} color={doc.color} />

        <div style={{
          display: 'flex', gap: 6, marginTop: 8,
        }}>
          {[0, 1, 2].map(i => (
            <div key={i} style={{
              width: 4, height: 4, borderRadius: '50%',
              background: doc.color, opacity: 0.4,
              animation: `pulse-dot 1.2s ease-in-out ${i * 0.2}s infinite`,
            }} />
          ))}
        </div>
      </div>
    </div>
  );
}

function WaitingState({ docStates }: { docStates: Record<string, { status: string }> }) {
  const generatingDoc = Object.entries(docStates).find(([, s]) => s.status === 'generating');
  const docId = generatingDoc?.[0] ?? 'overview';
  const doc = DOC_SCHEMA.find(d => d.id === docId);

  if (!doc) return null;
  return <DocGeneratingState doc={doc} />;
}
