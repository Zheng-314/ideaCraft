'use client';

interface QuotaIndicatorProps {
  remaining: number;
  credits: number;
  isPro: boolean;
}

export function QuotaIndicator({ remaining, credits, isPro }: QuotaIndicatorProps) {
  if (isPro) {
    return (
      <div style={{
        padding: '8px 16px',
        borderTop: '1px solid var(--border)',
        fontSize: 11,
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        flexShrink: 0,
      }}>
        <span style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 9,
          fontWeight: 700,
          letterSpacing: '.1em',
          color: 'var(--accent)',
          background: 'rgba(168,114,42,.1)',
          padding: '2px 7px',
          borderRadius: 3,
        }}>
          PRO
        </span>
        <span style={{ color: 'var(--text2)' }}>无限分析</span>
      </div>
    );
  }

  const isExhausted = remaining === 0 && credits === 0;

  return (
    <div style={{
      padding: '8px 16px',
      borderTop: '1px solid var(--border)',
      fontSize: 11,
      color: 'var(--text2)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexShrink: 0,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span>本月免费: <strong style={{ color: remaining > 0 ? 'var(--text)' : 'var(--red)' }}>{remaining}</strong>/3</span>
        {credits > 0 && (
          <span style={{ color: 'var(--muted)' }}>
            · 额度: <strong style={{ color: 'var(--text)' }}>{credits}</strong> 次
          </span>
        )}
      </div>
      {isExhausted && (
        <a href="/pricing" style={{
          color: 'var(--accent)',
          fontWeight: 600,
          textDecoration: 'none',
          fontSize: 11,
        }}>
          升级 →
        </a>
      )}
    </div>
  );
}
