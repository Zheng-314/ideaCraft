'use client';

import { useState } from 'react';
import TurndownService from 'turndown';
import { buildProductBrief } from '@/lib/utils/decision-card';
import { useTrack } from '@/lib/analytics/useTrack';

interface ExportToolbarProps {
  docStates: Record<string, { status: string; content: string | null }>;
  editedDocs: Record<string, string>;
  ideaText: string;
}

export function ExportToolbar({ docStates, editedDocs, ideaText }: ExportToolbarProps) {
  const track = useTrack();
  function getContent(docId: string): string | null {
    return editedDocs[docId] || docStates[docId]?.content || null;
  }

  const [toast, setToast] = useState('');

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  }

  function buildOverviewHtml(): string {
    const brief = buildProductBrief(ideaText);
    const scoreColor = brief.verdict === 'GO' ? '#2d7a4f' : brief.verdict === 'MAYBE' ? '#c96a1a' : '#be3a3a';
    const verdictLabel = brief.verdict === 'GO' ? '✓ 值得做' : brief.verdict === 'MAYBE' ? '~ 谨慎推进' : '✕ 需重新聚焦';

    const dimRows = brief.dimensions.map(d => {
      const c = d.signal === 'positive' ? '#2d7a4f' : d.signal === 'concern' ? '#be3a3a' : '#c96a1a';
      return `<div style="padding:12px 16px;border:1px solid #e4dfd8;border-radius:8px;background:#faf9f7">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px">
          <div style="width:6px;height:6px;border-radius:50%;background:${c};flex-shrink:0"></div>
          <span style="font-family:monospace;font-size:11px;color:${c};letter-spacing:.08em;text-transform:uppercase;font-weight:700">${d.title}</span>
        </div>
        <p style="font-size:13px;color:#6b6456;line-height:1.65;margin:0">${d.assessment}</p>
      </div>`;
    }).join('\n');

    return `
<h2 style="font-size:22px;font-weight:600;color:#1a1706;margin:40px 0 20px;padding-top:32px;border-top:1px solid #e4dfd8">产品总览</h2>

<div style="display:flex;align-items:center;gap:20px;padding:24px;background:#faf9f7;border:1px solid #e4dfd8;border-radius:12px;margin-bottom:20px">
  <svg viewBox="0 0 72 72" width="72" height="72" style="flex-shrink:0;transform:rotate(-90deg)">
    <circle cx="36" cy="36" r="30" fill="none" stroke="#e4dfd8" stroke-width="5"/>
    <circle cx="36" cy="36" r="30" fill="none" stroke="${scoreColor}" stroke-width="5"
      stroke-dasharray="${(2*Math.PI*30*brief.score/100).toFixed(1)} 999" stroke-linecap="round"/>
  </svg>
  <div>
    <div style="display:inline-block;margin-bottom:8px;font-family:monospace;font-size:12px;font-weight:700;color:${scoreColor};background:${scoreColor}18;padding:3px 14px;border-radius:20px;letter-spacing:.05em">${verdictLabel}</div>
    <p style="font-size:15px;font-weight:600;margin:0 0 6px;color:#1a1706">${brief.summaryLine}</p>
    <p style="font-size:13px;color:#6b6456;margin:0;line-height:1.6">${brief.verdictReason}</p>
  </div>
</div>

<div style="padding:20px;background:rgba(45,122,79,.06);border:1px solid rgba(45,122,79,.2);border-radius:10px;margin-bottom:16px">
  <div style="font-family:monospace;font-size:10px;color:#2d7a4f;letter-spacing:.12em;text-transform:uppercase;font-weight:700;margin-bottom:12px">最大的机会</div>
  ${brief.highlights.map((h, i) => `<div style="display:flex;gap:8px;margin-bottom:10px;align-items:flex-start"><span style="color:#2d7a4f;font-weight:700;flex-shrink:0">${i+1}.</span><span style="font-size:14px;color:#1a1706;line-height:1.6">${h}</span></div>`).join('')}
</div>

<div style="padding:20px;background:rgba(190,58,58,.05);border:1px solid rgba(190,58,58,.18);border-radius:10px;margin-bottom:16px">
  <div style="font-family:monospace;font-size:10px;color:#be3a3a;letter-spacing:.12em;text-transform:uppercase;font-weight:700;margin-bottom:12px">最大的挑战</div>
  ${brief.risks.map((r, i) => `<div style="display:flex;gap:8px;margin-bottom:10px;align-items:flex-start"><span style="color:#be3a3a;font-weight:700;flex-shrink:0">${i+1}.</span><span style="font-size:14px;color:#1a1706;line-height:1.6">${r}</span></div>`).join('')}
  <div style="margin-top:16px;padding-top:14px;border-top:1px solid rgba(190,58,58,.15)">
    <div style="font-family:monospace;font-size:10px;color:#a8722a;letter-spacing:.1em;text-transform:uppercase;margin-bottom:6px">现在就该做的</div>
    <p style="font-size:14px;font-weight:600;color:#1a1706;margin:0;line-height:1.65">${brief.firstAction}</p>
  </div>
</div>

<div style="padding:20px;background:#faf9f7;border:1px solid #e4dfd8;border-radius:10px">
  <div style="font-family:monospace;font-size:10px;color:#6b6456;letter-spacing:.12em;text-transform:uppercase;font-weight:700;margin-bottom:14px">维度评估</div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${dimRows}</div>
</div>`;
  }

  function handleExportHTML() {
    const docNames: Record<string, string> = {
      insight: '产品洞察',
      business: '商业化分析',
      tech: '技术方案',
      finance: '利润预测',
    };

    let sectionsHtml = '';

    // Overview
    sectionsHtml += buildOverviewHtml();

    // Reports
    for (const [id, name] of Object.entries(docNames)) {
      const content = getContent(id);
      if (!content) continue;
      sectionsHtml += `
<h2 style="font-size:22px;font-weight:600;color:#1a1706;margin:40px 0 16px;padding-top:32px;border-top:1px solid #e4dfd8">${name}</h2>
<div style="font-size:14px;line-height:1.8;color:#1a1706">${content}</div>`;
    }

    if (!sectionsHtml) {
      showToast('没有可导出的内容');
      return;
    }

    const html = `<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>IdeaCraft 分析报告</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', 'Noto Sans SC', sans-serif; max-width: 760px; margin: 0 auto; padding: 48px 32px; color: #1a1706; line-height: 1.7; background: #fff; }
  h1 { font-size: 28px; font-weight: 600; margin-bottom: 8px; }
  h2 { font-size: 22px; font-weight: 600; margin-top: 40px; margin-bottom: 16px; }
  h3 { font-size: 18px; margin-top: 28px; margin-bottom: 12px; }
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
  @media print { body { margin: 20px; padding: 0; } }
</style>
</head>
<body>
<div style="margin-bottom:36px;padding-bottom:24px;border-bottom:2px solid #a8722a">
  <h1>IdeaCraft 分析报告</h1>
  <p style="font-size:13px;color:#888;margin:0 0 12px">${new Date().toLocaleDateString('zh-CN')}</p>
  <p style="font-size:15px;color:#6b6456;line-height:1.7;margin:0;font-style:italic">"${ideaText.replace(/</g, '&lt;').replace(/>/g, '&gt;')}"</p>
</div>
${sectionsHtml}
<div style="margin-top:48px;padding-top:18px;border-top:1px solid #e4dfd8;text-align:center">
  <p style="font-size:11px;color:#b0a898;margin:0">由 IdeaCraft AI 生成 · ideacraft.ai</p>
</div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'IdeaCraft 分析报告.html';
    a.click();
    URL.revokeObjectURL(url);
    track('export_html');
    showToast('HTML 已下载');
  }

  function handleExportMarkdown() {
    const turndown = new TurndownService({ headingStyle: 'atx' });
    const docNames: Record<string, string> = {
      insight: '产品洞察',
      business: '商业化分析',
      tech: '技术方案',
      finance: '利润预测',
    };

    const brief = buildProductBrief(ideaText);
    const verdictLabel = brief.verdict === 'GO' ? '值得做' : brief.verdict === 'MAYBE' ? '谨慎推进' : '需重新聚焦';

    let md = `# IdeaCraft 分析报告\n\n> ${ideaText}\n\n---\n\n`;

    // Overview
    md += `## 产品总览\n\n`;
    md += `**评分：${brief.score}/100 | 结论：${verdictLabel}**\n\n`;
    md += `${brief.summaryLine}\n\n`;
    md += `${brief.verdictReason}\n\n`;

    md += `### 最大的机会\n\n`;
    brief.highlights.forEach((h, i) => { md += `${i + 1}. ${h}\n\n`; });

    md += `### 最大的挑战\n\n`;
    brief.risks.forEach((r, i) => { md += `${i + 1}. ${r}\n\n`; });
    md += `**现在就该做的：** ${brief.firstAction}\n\n`;

    md += `### 维度评估\n\n`;
    brief.dimensions.forEach(d => {
      const icon = d.signal === 'positive' ? '🟢' : d.signal === 'concern' ? '🔴' : '🟡';
      md += `${icon} **${d.title}** — ${d.assessment}\n\n`;
    });
    md += `---\n\n`;

    // Reports
    for (const [id, name] of Object.entries(docNames)) {
      const content = getContent(id);
      if (!content) continue;
      md += `## ${name}\n\n${turndown.turndown(content)}\n\n---\n\n`;
    }

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'IdeaCraft 分析报告.md';
    a.click();
    URL.revokeObjectURL(url);
    track('export_markdown');
    showToast('Markdown 已下载');
  }

  const btnStyle: React.CSSProperties = {
    display: 'flex', alignItems: 'center', gap: 6,
    padding: '8px 16px', borderRadius: 6, fontSize: 12.5, fontWeight: 500,
    border: '1px solid var(--border2)', background: 'var(--surface)',
    color: 'var(--text2)', cursor: 'pointer',
    fontFamily: 'var(--font-body)', transition: 'all 0.15s',
  };

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8,
      padding: '12px 24px',
      borderTop: '1px solid var(--border)',
      background: 'var(--surface)',
      position: 'relative', flexShrink: 0,
    }}>
      <span style={{
        fontFamily: 'var(--font-mono)', fontSize: 10,
        color: 'var(--muted)', letterSpacing: '0.08em', marginRight: 8,
      }}>
        导出
      </span>
      <button onClick={handleExportHTML} style={btnStyle}>HTML</button>
      <button onClick={handleExportMarkdown} style={btnStyle}>Markdown</button>

      {toast && (
        <div style={{
          position: 'absolute', bottom: '100%', left: '50%',
          transform: 'translateX(-50%)', marginBottom: 8,
          padding: '6px 16px', borderRadius: 6,
          background: 'var(--text)', color: 'var(--bg)',
          fontSize: 12, whiteSpace: 'nowrap',
          animation: 'fadeInUp 0.2s ease',
        }}>
          {toast}
        </div>
      )}
    </div>
  );
}
