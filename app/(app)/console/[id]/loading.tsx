'use client';

import { useState, useEffect } from 'react';

const TIPS = [
  '正在加载产品控制台...',
  '准备分析数据...',
  '连接工作台...',
];

export default function ConsoleLoadingPage() {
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
    <div style={{ minHeight: '100vh', background: '#07080f', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
      <div style={{ position: 'relative', width: 48, height: 48 }}>
        <div style={{ position: 'absolute', inset: 0, border: '2px solid rgba(196,136,58,.2)', borderTopColor: 'rgba(196,136,58,.8)', borderRadius: '50%', animation: 'spin-ring 1s linear infinite' }} />
        <div style={{ position: 'absolute', inset: 6, border: '1.5px solid transparent', borderBottomColor: 'rgba(196,136,58,.5)', borderRadius: '50%', animation: 'spin-ring 1.4s linear infinite reverse' }} />
        <div style={{ position: 'absolute', inset: 12, border: '1px solid transparent', borderRightColor: 'rgba(196,136,58,.3)', borderRadius: '50%', animation: 'spin-ring 1.8s linear infinite' }} />
      </div>
      <p style={{
        fontFamily: 'IBM Plex Mono, monospace', fontSize: 11, color: 'rgba(255,255,255,.35)', letterSpacing: '.08em',
        opacity: visible ? 1 : 0, transition: 'opacity 0.3s ease', minHeight: 18,
      }}>
        {TIPS[tipIdx]}
      </p>
    </div>
  );
}
