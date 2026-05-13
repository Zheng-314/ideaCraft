'use client';

import { ROI_DATA } from '@/lib/utils/roi-data';

export function ROIMetrics() {
  const base = ROI_DATA.base;
  const m12 = base[11];
  const m6 = base[5];

  const metrics = [
    { label: '12个月基准 MRR', value: `$${(m12 / 1000).toFixed(0)}k`, sub: '基于同类产品对标', trend: '+' },
    { label: '6个月节点', value: `$${(m6 / 1000).toFixed(0)}k`, sub: '关键验证里程碑', trend: '+' },
    { label: '保守 vs 乐观', value: '10×', sub: '预测区间倍数', trend: '' },
    { label: '盈亏平衡预计', value: 'M3–M5', sub: '取决于获客速度', trend: '' },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, marginTop: 16 }}>
      {metrics.map((m) => (
        <div
          key={m.label}
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 7,
            padding: 16,
          }}
        >
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--muted)', letterSpacing: '0.09em', textTransform: 'uppercase', marginBottom: 8 }}>
            {m.label}
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 26, color: 'var(--text)' }}>
            {m.value}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 4 }}>{m.sub}</div>
          {m.trend && (
            <div style={{ fontSize: 10, color: 'var(--green)', marginTop: 3 }}>↑ 成长预期</div>
          )}
        </div>
      ))}
    </div>
  );
}
