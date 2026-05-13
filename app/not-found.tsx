import Link from 'next/link';

export default function NotFound() {
  return (
    <div style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 }}>
      <h2 style={{ fontSize: 20, fontWeight: 600 }}>页面不存在</h2>
      <p style={{ color: 'var(--text2)', fontSize: 14 }}>你访问的页面不存在或已被移除。</p>
      <Link
        href="/"
        style={{ padding: '8px 20px', borderRadius: 6, background: 'var(--accent)', color: '#000', fontWeight: 600, textDecoration: 'none', fontSize: 14 }}
      >
        回到首页
      </Link>
    </div>
  );
}
