'use client';

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 }}>
      <h2 style={{ fontSize: 20, fontWeight: 600 }}>出错了</h2>
      <p style={{ color: 'var(--text2)', fontSize: 14 }}>页面加载出现问题，请稍后重试。</p>
      <button
        onClick={() => reset()}
        style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: 'var(--accent)', color: '#000', fontWeight: 600, cursor: 'pointer', fontSize: 14 }}
      >
        重试
      </button>
    </div>
  );
}
