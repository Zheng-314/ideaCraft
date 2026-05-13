'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { ROI_DATA, ROI_MONTHS } from '@/lib/utils/roi-data';

const data = ROI_MONTHS.map((month, i) => ({
  month,
  保守: ROI_DATA.conservative[i],
  基准: ROI_DATA.base[i],
  乐观: ROI_DATA.optimistic[i],
}));

function fmt(v: number) {
  if (v >= 1000) return `$${(v / 1000).toFixed(0)}k`;
  return `$${v}`;
}

export function ROIChart() {
  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, padding: '24px 16px 16px' }}>
      <div style={{ display: 'flex', gap: 20, marginBottom: 20, paddingLeft: 8 }}>
        {[
          { label: '保守情景', color: '#888' },
          { label: '基准情景', color: 'var(--accent)' },
          { label: '乐观情景', color: '#bbb' },
        ].map((l) => (
          <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <div style={{ width: 24, height: 2, background: l.color, borderRadius: 1 }} />
            <span style={{ fontSize: 12, color: 'var(--text2)' }}>{l.label}</span>
          </div>
        ))}
      </div>

      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data} margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={fmt} tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} width={44} />
          <Tooltip
            formatter={(v) => fmt(Number(v))}
            contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 6, fontSize: 12 }}
          />
          <Line type="monotone" dataKey="保守" stroke="#888" strokeWidth={1.5} dot={false} />
          <Line type="monotone" dataKey="基准" stroke="var(--accent)" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="乐观" stroke="#bbb" strokeWidth={1.5} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
