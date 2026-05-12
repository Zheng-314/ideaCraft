'use client';

import { useState } from 'react';
import TurndownService from 'turndown';

interface ExportToolbarProps {
  docStates: Record<string, { status: string; content: string | null }>;
  editedDocs: Record<string, string>;
  ideaText: string;
}

export function ExportToolbar({ docStates, editedDocs, ideaText }: ExportToolbarProps) {
  function getContent(docId: string): string | null {
    return editedDocs[docId] || docStates[docId]?.content || null;
  }

  const [toast, setToast] = useState('');

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  }

  function handlePrintPDF() {
    window.print();
  }

  function handleExportMarkdown() {
    const turndown = new TurndownService({ headingStyle: 'atx' });
    const docNames: Record<string, string> = {
      insight: '产品洞察',
      business: '商业化分析',
      tech: '技术方案',
      finance: '利润预测',
    };

    let md = `# IdeaLens 分析报告\n\n> ${ideaText}\n\n---\n\n`;

    for (const [id, name] of Object.entries(docNames)) {
      const content = getContent(id);
      if (!content) continue;
      md += `## ${name}\n\n${turndown.turndown(content)}\n\n---\n\n`;
    }

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'IdeaLens 分析报告.md';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Markdown 已下载');
  }

  async function handleCopyAll() {
    const docNames: Record<string, string> = {
      insight: '【产品洞察】',
      business: '【商业化分析】',
      tech: '【技术方案】',
      finance: '【利润预测】',
    };

    let text = `IdeaLens 分析报告\n${ideaText}\n\n`;

    for (const [id, name] of Object.entries(docNames)) {
      const content = getContent(id);
      if (!content) continue;
      const plain = content.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
      text += `${name}\n${plain}\n\n`;
    }

    await navigator.clipboard.writeText(text);
    showToast('已复制到剪贴板');
  }

  const btnStyle: React.CSSProperties = {
    display: 'flex', alignItems: 'center', gap: 6,
    padding: '8px 14px', borderRadius: 6, fontSize: 12,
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
      position: 'relative',
    }}>
      <span style={{
        fontFamily: 'var(--font-mono)', fontSize: 10,
        color: 'var(--muted)', letterSpacing: '0.08em', marginRight: 8,
      }}>
        导出
      </span>
      <button onClick={handlePrintPDF} style={btnStyle}>PDF</button>
      <button onClick={handleExportMarkdown} style={btnStyle}>Markdown</button>
      <button onClick={handleCopyAll} style={btnStyle}>复制全部</button>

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
