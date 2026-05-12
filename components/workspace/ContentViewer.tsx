'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { DOC_SCHEMA } from '@/lib/schemas/docs';
// import { DocReader } from './DocReader';
import { EditableDocReader } from './EditableDocReader';
import { BetaTools } from './BetaTools';
import { buildProductBrief, type ProductBriefData } from '@/lib/utils/decision-card';
import { ExportToolbar } from './ExportToolbar';
import { AnonymousGate } from './AnonymousGate';
import { useWorkspaceStore } from '@/store/workspace';

interface ContentViewerProps {
  ideaText: string;
  activeDocId: string | null;
  docStates: Record<string, { status: string; content: string | null; errorMsg: string | null }>;
  isComplete?: boolean;
  isAnonymous?: boolean;
  onSelectDoc: (id: string) => void;
}

const SPRING = { type: 'spring', stiffness: 280, damping: 28, mass: 0.9 } as const;

const SIG_COLOR = { positive: '#2d7a4f', neutral: '#c96a1a', concern: '#be3a3a' } as const;

export function ContentViewer({ ideaText, activeDocId, docStates, isComplete, isAnonymous, onSelectDoc }: ContentViewerProps) {
  const editedDocs = useWorkspaceStore((s) => s.editedDocs);
  const setEditedDoc = useWorkspaceStore((s) => s.setEditedDoc);
  const activeDoc = activeDocId ? DOC_SCHEMA.find((d) => d.id === activeDocId) : null;
  const isOverview = activeDocId === 'overview';

  const docIndex = activeDoc ? DOC_SCHEMA.findIndex((d) => d.id === activeDocId) : -1;
  const prevDoc = docIndex > 0 ? DOC_SCHEMA[docIndex - 1] : null;
  const nextDoc = docIndex < DOC_SCHEMA.length - 1 ? DOC_SCHEMA[docIndex + 1] : null;

  function downloadDoc(title: string, content: string) {
    const html = buildHtmlWrapper(title, content);
    triggerDownload(html, `${title}.html`);
  }

  function downloadOverview() {
    const brief = buildProductBrief(ideaText);
    const scoreColor = brief.verdict === 'GO' ? '#2d7a4f' : brief.verdict === 'MAYBE' ? '#c96a1a' : '#be3a3a';
    const verdictLabel = brief.verdict === 'GO' ? '✓ 值得做' : brief.verdict === 'MAYBE' ? '~ 谨慎推进' : '✕ 需重新聚焦';

    const dimRows = brief.dimensions.map(d => {
      const c = d.signal === 'positive' ? '#2d7a4f' : d.signal === 'concern' ? '#be3a3a' : '#c96a1a';
      return `<div style="padding:10px 14px;border:1px solid #e4dfd8;border-radius:8px;background:#faf9f7">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:5px">
          <div style="width:5px;height:5px;border-radius:50%;background:${c};flex-shrink:0"></div>
          <span style="font-family:monospace;font-size:10px;color:${c};letter-spacing:.08em;text-transform:uppercase;font-weight:700">${d.title}</span>
        </div>
        <p style="font-size:12px;color:#6b6456;line-height:1.65;margin:0">${d.assessment}</p>
      </div>`;
    }).join('\n');

    const content = `
<div style="display:flex;align-items:center;gap:18px;padding:20px 24px;background:#faf9f7;border:1px solid #e4dfd8;border-radius:12px;margin-bottom:20px">
  <svg viewBox="0 0 72 72" width="72" height="72" style="flex-shrink:0;transform:rotate(-90deg)">
    <circle cx="36" cy="36" r="30" fill="none" stroke="#e4dfd8" stroke-width="5"/>
    <circle cx="36" cy="36" r="30" fill="none" stroke="${scoreColor}" stroke-width="5"
      stroke-dasharray="${(2*Math.PI*30*brief.score/100).toFixed(1)} 999" stroke-linecap="round"/>
  </svg>
  <div>
    <div style="display:inline-block;margin-bottom:8px;font-family:monospace;font-size:11px;font-weight:700;color:${scoreColor};background:${scoreColor}18;padding:3px 12px;border-radius:20px;letter-spacing:.05em">${verdictLabel}</div>
    <p style="font-size:14px;font-weight:600;margin:0 0 5px;color:#1a1706">${brief.summaryLine}</p>
    <p style="font-size:12px;color:#6b6456;margin:0;line-height:1.6">${brief.verdictReason}</p>
  </div>
</div>

<div style="padding:18px 20px;background:rgba(45,122,79,.06);border:1px solid rgba(45,122,79,.2);border-radius:10px;margin-bottom:16px">
  <div style="font-family:monospace;font-size:9px;color:#2d7a4f;letter-spacing:.12em;text-transform:uppercase;font-weight:700;margin-bottom:10px">最大的机会</div>
  ${brief.highlights.map((h, i) => `<div style="display:flex;gap:8px;margin-bottom:8px;align-items:flex-start"><span style="color:#2d7a4f;font-weight:700;flex-shrink:0">${i+1}.</span><span style="font-size:13px;color:#1a1706;line-height:1.6">${h}</span></div>`).join('')}
</div>

<div style="padding:18px 20px;background:rgba(190,58,58,.05);border:1px solid rgba(190,58,58,.18);border-radius:10px;margin-bottom:16px">
  <div style="font-family:monospace;font-size:9px;color:#be3a3a;letter-spacing:.12em;text-transform:uppercase;font-weight:700;margin-bottom:10px">最大的挑战</div>
  ${brief.risks.map((r, i) => `<div style="display:flex;gap:8px;margin-bottom:8px;align-items:flex-start"><span style="color:#be3a3a;font-weight:700;flex-shrink:0">${i+1}.</span><span style="font-size:13px;color:#1a1706;line-height:1.6">${r}</span></div>`).join('')}
  <div style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(190,58,58,.15)">
    <div style="font-family:monospace;font-size:9px;color:#a8722a;letter-spacing:.1em;text-transform:uppercase;margin-bottom:5px">现在就该做的</div>
    <p style="font-size:13px;font-weight:600;color:#1a1706;margin:0;line-height:1.65">${brief.firstAction}</p>
  </div>
</div>

<div style="padding:18px 20px;background:#faf9f7;border:1px solid #e4dfd8;border-radius:10px">
  <div style="font-family:monospace;font-size:9px;color:#6b6456;letter-spacing:.12em;text-transform:uppercase;font-weight:700;margin-bottom:12px">维度评估</div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${dimRows}</div>
</div>`;

    triggerDownload(buildHtmlWrapper('产品总览', content), '产品总览.html');
  }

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
          {!activeDocId && <EmptyState />}

          {/* ── 总览页 ── */}
          {isOverview && (
            <div style={{ padding: '40px 48px 60px', maxWidth: 760 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', letterSpacing: '0.08em' }}>
                  文档 00
                </div>
                <button onClick={downloadOverview} style={downloadBtnStyle} title="下载总览">
                  ↓ 下载
                </button>
              </div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32, letterSpacing: '-0.5px', marginBottom: 28 }}>
                产品总览
              </h1>
              <ProductBrief ideaText={ideaText} />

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

          {/* ── 报告文档页 ── */}
          {activeDoc && docStates[activeDoc.id]?.content && (
            <div style={{ padding: '40px 48px 60px', maxWidth: 760 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: activeDoc.color }} />
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', letterSpacing: '0.08em' }}>
                    报告 {activeDoc.num}
                  </span>
                </div>
                <button
                  onClick={() => downloadDoc(activeDoc.title, docStates[activeDoc.id].content!)}
                  style={downloadBtnStyle}
                  title="下载此报告"
                >
                  ↓ 下载
                </button>
              </div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32, letterSpacing: '-0.5px', marginBottom: 8 }}>
                {activeDoc.title}
              </h1>
              <p style={{ fontSize: 14, color: 'var(--text2)', marginBottom: 36, lineHeight: 1.6 }}>
                {activeDoc.subtitle}
              </p>
              <AnonymousGate isAnonymous={!!isAnonymous}>
                <EditableDocReader
                  content={docStates[activeDoc.id].content!}
                  editedContent={editedDocs[activeDoc.id]}
                  onSave={(newContent) => setEditedDoc(activeDoc.id, newContent)}
                />
              </AnonymousGate>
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

// ── Helpers ───────────────────────────────────────────────────────────────────

function buildHtmlWrapper(title: string, content: string): string {
  return `<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 800px; margin: 40px auto; padding: 0 24px; color: #1a1a1a; line-height: 1.7; }
  h1 { font-size: 28px; margin-bottom: 8px; }
  h3 { font-size: 18px; margin-top: 32px; margin-bottom: 12px; border-bottom: 1px solid #eee; padding-bottom: 6px; }
  h4 { font-size: 15px; margin-top: 20px; color: #444; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px; }
  th { background: #f5f5f5; padding: 10px 12px; text-align: left; font-weight: 600; border: 1px solid #e0e0e0; }
  td { padding: 9px 12px; border: 1px solid #e0e0e0; }
  tr:nth-child(even) td { background: #fafafa; }
  ul, ol { padding-left: 20px; }
  li { margin-bottom: 6px; }
  .highlight { background: #fffbeb; border-left: 3px solid #f5a623; padding: 12px 16px; border-radius: 4px; margin: 16px 0; }
  .tag { display: inline-block; background: #f0f0f0; border-radius: 4px; padding: 2px 8px; font-size: 13px; margin: 2px; }
  .risk-badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 12px; font-weight: 600; }
  .risk-high { background: #fee2e2; color: #dc2626; }
  .risk-med { background: #fef3c7; color: #d97706; }
  .risk-low { background: #dcfce7; color: #16a34a; }
  @media print { body { margin: 20px; } }
</style>
</head>
<body>
<h1>${title}</h1>
<p style="color:#888;font-size:13px;margin-bottom:32px">由 IdeaCraft AI 生成 · ${new Date().toLocaleDateString('zh-CN')}</p>
${content}
</body>
</html>`;
}

function triggerDownload(html: string, filename: string) {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const navBtnStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 7,
  fontSize: 12, color: 'var(--text2)',
  padding: '7px 13px', borderRadius: 5,
  border: '1px solid var(--border2)',
  cursor: 'pointer', background: 'none',
  fontFamily: 'var(--font-body)', transition: 'all 0.18s',
};

const downloadBtnStyle: React.CSSProperties = {
  fontSize: 12, color: 'var(--muted)',
  padding: '5px 11px', borderRadius: 5,
  border: '1px solid var(--border2)',
  cursor: 'pointer', background: 'none',
  fontFamily: 'var(--font-mono)', transition: 'all 0.18s',
};

function EmptyState() {
  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
      <div style={{ fontSize: 32, color: 'var(--border2)', fontFamily: 'var(--font-display)' }}>◎</div>
      <p style={{ fontSize: 13, color: 'var(--muted)' }}>报告生成后点击左侧列表查看</p>
    </div>
  );
}

// ── Product Brief ─────────────────────────────────────────────────────────────

function ProductBrief({ ideaText }: { ideaText: string }) {
  const brief = buildProductBrief(ideaText);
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
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {brief.dimensions.map((d) => {
            const c = SIG_COLOR[d.signal];
            return (
              <div key={d.num} style={{ padding: '10px 12px', borderRadius: 8, background: 'var(--bg)', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 }}>
                  <div style={{ width: 5, height: 5, borderRadius: '50%', flexShrink: 0, background: c }} />
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: c, letterSpacing: '.1em', textTransform: 'uppercase', fontWeight: 700 }}>
                    {d.title}
                  </span>
                </div>
                <p style={{ fontSize: 11.5, color: 'var(--text2)', lineHeight: 1.6, margin: 0 }}>{d.assessment}</p>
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
