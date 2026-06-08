'use client';

interface QuotaGateProps {
  children: React.ReactNode;
  isLocked: boolean;
  lockReason: 'quota' | 'anonymous';
}

export function QuotaGate({ children, isLocked, lockReason }: QuotaGateProps) {
  if (!isLocked) return <>{children}</>;

  return (
    <div style={{ position: 'relative' }}>
      <div style={{ maxHeight: 300, overflow: 'hidden', filter: 'blur(2px)' }}>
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
          {lockReason === 'anonymous' ? '登录后查看完整报告' : '升级后查看完整报告'}
        </p>
        <p style={{
          fontSize: 12, color: 'var(--text2)', marginBottom: 20, lineHeight: 1.6,
        }}>
          {lockReason === 'anonymous'
            ? '注册免费，每月可进行 3 次完整分析'
            : '免费查看产品总览，升级 Pro 无限分析或购买次数包解锁全部报告'}
        </p>
        <a
          href={lockReason === 'anonymous' ? '/login' : '/pricing'}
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
          {lockReason === 'anonymous' ? '登录解锁完整报告' : '查看升级方案'}
        </a>
      </div>
    </div>
  );
}
