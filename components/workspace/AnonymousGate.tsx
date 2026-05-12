'use client';

interface AnonymousGateProps {
  children: React.ReactNode;
  isAnonymous: boolean;
}

export function AnonymousGate({ children, isAnonymous }: AnonymousGateProps) {
  if (!isAnonymous) return <>{children}</>;

  return (
    <div style={{ position: 'relative' }}>
      <div style={{ maxHeight: 300, overflow: 'hidden' }}>
        {children}
      </div>
      <div style={{
        position: 'absolute',
        top: 120,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'linear-gradient(to bottom, transparent 0%, var(--bg) 60%)',
        pointerEvents: 'none',
        zIndex: 2,
      }} />
      <div style={{
        position: 'relative',
        zIndex: 3,
        textAlign: 'center',
        padding: '40px 24px 24px',
        marginTop: -40,
      }}>
        <p style={{
          fontSize: 14, color: 'var(--text)', fontWeight: 500, marginBottom: 8,
        }}>
          登录后查看完整报告
        </p>
        <p style={{
          fontSize: 12, color: 'var(--text2)', marginBottom: 20, lineHeight: 1.6,
        }}>
          注册免费，每月可进行 3 次完整分析
        </p>
        <a
          href="/login"
          style={{
            display: 'inline-block',
            padding: '10px 28px',
            background: 'var(--accent)',
            color: '#000',
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 600,
            textDecoration: 'none',
            transition: 'background 0.15s',
          }}
        >
          登录解锁完整报告
        </a>
      </div>
    </div>
  );
}
