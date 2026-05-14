'use client';

import { useState, useEffect } from 'react';
import { Nav } from '@/components/Nav';

const TIPS = [
  '正在加载想法库...',
  '获取你的分析记录...',
  '准备就绪...',
];

export default function LibraryLoading() {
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
    <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingTop: 56 }}>
      <Nav activePath="/library" />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 'calc(100vh - 56px)', gap: 20 }}>
        <div style={{ position: 'relative', width: 48, height: 48 }}>
          <div style={{ position: 'absolute', inset: 0, border: '2px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin-ring 1s linear infinite' }} />
          <div style={{ position: 'absolute', inset: 7, border: '1.5px solid transparent', borderBottomColor: 'var(--accent)', borderRadius: '50%', animation: 'spin-ring 1.4s linear infinite reverse' }} />
        </div>
        <p style={{
          fontSize: 13, color: 'var(--muted)',
          opacity: visible ? 1 : 0, transition: 'opacity 0.3s ease', minHeight: 20,
        }}>
          {TIPS[tipIdx]}
        </p>
      </div>
    </div>
  );
}
