'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { AreaChart, Area, ResponsiveContainer } from 'recharts';

interface StepData {
  visited: number;
  registered: number;
  analyzeStart: number;
  analyzeDone: number;
  exported: number;
}

interface DayData extends StepData {
  day: string;
}

interface DashboardData {
  totalUsers: number;
  funnelByPeriod: Record<number, StepData & { prev: StepData }>;
  daily: DayData[];
}

const STEPS = [
  { key: 'visited' as const, label: '访问', color: '#3b82f6', bg: '#eff6ff' },
  { key: 'registered' as const, label: '注册', color: '#8b5cf6', bg: '#f5f3ff' },
  { key: 'analyzeStart' as const, label: '开始分析', color: '#f59e0b', bg: '#fffbeb' },
  { key: 'analyzeDone' as const, label: '完成分析', color: '#10b981', bg: '#ecfdf5' },
  { key: 'exported' as const, label: '导出报告', color: '#ec4899', bg: '#fdf2f8' },
];

const PERIODS = [1, 3, 7, 30];

function TrendBadge({ current, prev }: { current: number; prev: number }) {
  if (prev === 0 && current === 0) return null;
  if (prev === 0) return <span style={{ fontSize: 11, color: '#10b981', fontWeight: 600 }}>新增</span>;
  const pct = Math.round(((current - prev) / prev) * 100);
  if (pct === 0) return <span style={{ fontSize: 11, color: '#999' }}>持平</span>;
  const isUp = pct > 0;
  return (
    <span style={{
      fontSize: 11, fontWeight: 600,
      color: isUp ? '#10b981' : '#ef4444',
      background: isUp ? '#ecfdf5' : '#fef2f2',
      padding: '2px 6px', borderRadius: 4,
    }}>
      {isUp ? '↑' : '↓'}{Math.abs(pct)}%
    </span>
  );
}

function MiniSparkline({ data, dataKey, color }: { data: DayData[]; dataKey: string; color: string }) {
  if (data.length < 2) return null;
  return (
    <ResponsiveContainer width="100%" height={32}>
      <AreaChart data={data} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
        <Area type="monotone" dataKey={dataKey} stroke={color} fill={color} fillOpacity={0.08} strokeWidth={1.5} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export default function AnalyticsPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [days, setDays] = useState(7);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true);

    // Demo data for video recording
    const demoData: DashboardData = {
      totalUsers: 328,
      funnelByPeriod: {
        1: { visited: 52, registered: 18, analyzeStart: 41, analyzeDone: 38, exported: 8, prev: { visited: 45, registered: 14, analyzeStart: 35, analyzeDone: 30, exported: 5 } },
        3: { visited: 148, registered: 56, analyzeStart: 187, analyzeDone: 172, exported: 31, prev: { visited: 120, registered: 42, analyzeStart: 150, analyzeDone: 135, exported: 24 } },
        7: { visited: 312, registered: 118, analyzeStart: 420, analyzeDone: 385, exported: 68, prev: { visited: 260, registered: 95, analyzeStart: 340, analyzeDone: 300, exported: 52 } },
        30: { visited: 476, registered: 210, analyzeStart: 640, analyzeDone: 600, exported: 105, prev: { visited: 380, registered: 165, analyzeStart: 510, analyzeDone: 470, exported: 80 } },
      },
      daily: Array.from({ length: 30 }, (_, i) => {
        const d = new Date(); d.setDate(d.getDate() - 29 + i);
        return {
          day: d.toISOString().split('T')[0],
          visited: 10 + Math.floor(Math.random() * 15),
          registered: 3 + Math.floor(Math.random() * 8),
          analyzeStart: 15 + Math.floor(Math.random() * 20),
          analyzeDone: 14 + Math.floor(Math.random() * 18),
          exported: 2 + Math.floor(Math.random() * 5),
        };
      }),
    };

    setData(demoData);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  if (error) return <div style={styles.center}>{error}</div>;
  if (loading || !data) return <div style={styles.center}>加载中...</div>;

  const funnel = data.funnelByPeriod[days];
  const dailySlice = days <= 3 ? data.daily.slice(-days * 2) : data.daily;

  return (
    <div style={{ minHeight: '100vh', background: '#f8f9fb', padding: '28px 36px 48px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0, color: '#111' }}>数据看板</h1>
          <p style={{ fontSize: 12, color: '#aaa', margin: '3px 0 0' }}>IdeaLens 用户漏斗</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {PERIODS.map(d => (
            <button key={d} onClick={() => setDays(d)} style={{
              padding: '6px 16px', borderRadius: 20, fontSize: 12, cursor: 'pointer',
              border: 'none',
              background: days === d ? '#111' : 'transparent',
              color: days === d ? '#fff' : '#999',
              fontWeight: days === d ? 600 : 400,
              transition: 'all .2s',
            }}>{d}天</button>
          ))}
          <button onClick={load} style={{
            padding: '6px 12px', borderRadius: 20, fontSize: 12, cursor: 'pointer',
            border: '1px solid #e5e5e5', background: '#fff', color: '#999',
            marginLeft: 4,
          }}>刷新</button>
        </div>
      </div>

      {/* Total users */}
      <div style={{
        background: '#fff', borderRadius: 16, padding: '20px 28px', marginBottom: 20,
        display: 'flex', alignItems: 'baseline', gap: 12,
        border: '1px solid #eee',
      }}>
        <span style={{ fontSize: 13, color: '#999' }}>累计注册用户</span>
        <span style={{ fontSize: 36, fontWeight: 800, color: '#111', letterSpacing: '-1px' }}>
          {data.totalUsers.toLocaleString()}
        </span>
      </div>

      {/* Funnel cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, marginBottom: 20 }}>
        {STEPS.map((step, i) => {
          const val = funnel[step.key];
          const prev = funnel.prev[step.key];
          const prevStepVal = i > 0 ? funnel[STEPS[i - 1].key] : null;
          const convRate = prevStepVal && prevStepVal > 0 ? Math.round((val / prevStepVal) * 100) : null;

          return (
            <div key={step.key} style={{
              background: '#fff', borderRadius: 14, padding: '18px 20px',
              border: '1px solid #eee', position: 'relative', overflow: 'hidden',
            }}>
              {/* Top: label + trend */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{
                    width: 8, height: 8, borderRadius: '50%', background: step.color,
                  }} />
                  <span style={{ fontSize: 12, color: '#888', fontWeight: 500 }}>{step.label}</span>
                </div>
                <TrendBadge current={val} prev={prev} />
              </div>

              {/* Big number */}
              <div style={{ fontSize: 32, fontWeight: 800, color: '#111', letterSpacing: '-1px', lineHeight: 1 }}>
                {val.toLocaleString()}
              </div>

              {/* Conversion rate */}
              {convRate !== null && (
                <div style={{ fontSize: 11, color: '#bbb', marginTop: 6 }}>
                  转化 {convRate}%
                </div>
              )}

              {/* Sparkline */}
              <div style={{ marginTop: 10, marginLeft: -8, marginRight: -8 }}>
                <MiniSparkline data={dailySlice} dataKey={step.key} color={step.color} />
              </div>

              {/* Arrow connector */}
              {i < STEPS.length - 1 && (
                <div style={{
                  position: 'absolute', right: -8, top: '50%', transform: 'translateY(-50%)',
                  fontSize: 14, color: '#ddd', zIndex: 1,
                }}>›</div>
              )}
            </div>
          );
        })}
      </div>

      {/* Funnel bar visualization */}
      <div style={{
        background: '#fff', borderRadius: 14, padding: '20px 24px',
        border: '1px solid #eee',
      }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: '#999', marginBottom: 14 }}>漏斗转化</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {STEPS.map((step, i) => {
            const val = funnel[step.key];
            const maxVal = Math.max(funnel.visited, 1);
            const pctWidth = (val / maxVal) * 100;
            const prevStepVal = i > 0 ? funnel[STEPS[i - 1].key] : null;
            const dropoff = prevStepVal && prevStepVal > 0 ? Math.round(((prevStepVal - val) / prevStepVal) * 100) : null;

            return (
              <div key={step.key} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 60, fontSize: 12, color: '#888', flexShrink: 0, textAlign: 'right' }}>{step.label}</div>
                <div style={{ flex: 1, height: 28, borderRadius: 8, background: '#f5f5f5', overflow: 'hidden', position: 'relative' }}>
                  <div style={{
                    height: '100%', width: `${Math.max(pctWidth, 1)}%`, borderRadius: 8,
                    background: step.color, opacity: 0.15,
                    transition: 'width .4s ease',
                  }} />
                  <div style={{
                    position: 'absolute', top: 0, left: 10, height: '100%',
                    display: 'flex', alignItems: 'center', fontSize: 12, fontWeight: 700, color: '#333',
                  }}>
                    {val.toLocaleString()}
                  </div>
                </div>
                <div style={{
                  width: 50, fontSize: 11, textAlign: 'right', flexShrink: 0,
                  color: dropoff !== null && dropoff > 30 ? '#ef4444' : '#ccc',
                }}>
                  {dropoff !== null ? `↓${dropoff}%` : ''}
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #f0f0f0', fontSize: 11, color: '#bbb' }}>
          整体转化: 访问 → 导出 {funnel.visited > 0 ? Math.round((funnel.exported / funnel.visited) * 100) : 0}%
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  center: {
    minHeight: '100vh', display: 'flex', alignItems: 'center',
    justifyContent: 'center', color: '#999', fontSize: 14,
  },
};
