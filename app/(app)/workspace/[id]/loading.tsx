'use client';

import { useState, useEffect } from 'react';

const TIPS = [
  '正在加载工作台...',
  '准备文档视图...',
  '连接分析引擎...',
];

export default function WorkspaceLoading() {
  const [tipIdx, setTipIdx] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setVisible(false);
      setTimeout(() => { setTipIdx(i => (i + 1) % TIPS.length); setVisible(true); }, 300);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20, paddingTop: 56 }}>
      <div style={{ position: 'relative', width: 56, height: 56 }}>
        <div style={{ position: 'absolute', inset: 0, border: '2px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin-ring 1s linear infinite' }} />
        <div style={{ position: 'absolute', inset: 8, border: '1.5px solid transparent', borderBottomColor: 'var(--accent)', borderRadius: '50%', animation: 'spin-ring 1.4s linear infinite reverse' }} />
        <div style={{ position: 'absolute', inset: 16, border: '1px solid transparent', borderRightColor: 'var(--accent)', borderRadius: '50%', animation: 'spin-ring 1.8s linear infinite', opacity: 0.5 }} />
        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)', animation: 'pulse-dot 1.5s ease-in-out infinite' }} />
      </div>
      <p style={{
        fontSize: 13, color: 'var(--muted)',
        opacity: visible ? 1 : 0, transition: 'opacity 0.3s ease', minHeight: 20,
      }}>
        {TIPS[tipIdx]}
      </p>
    </div>
  );
}
