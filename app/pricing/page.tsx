'use client';

import { Nav } from '@/components/Nav';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { useTrack } from '@/lib/analytics/useTrack';

interface User {
  id: string;
  email: string;
  subscription: 'free' | 'pro';
}

export default function PricingPage() {
  const router = useRouter();
  const track = useTrack();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => { track('page_view', { page: 'pricing' }); }, [track]);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState(false);
  const [upgradeError, setUpgradeError] = useState('');

  useEffect(() => {
    fetch('/api/auth/user')
      .then(res => res.json())
      .then(data => {
        setUser(data.user);
        setLoading(false);
      });
  }, []);

  async function handleUpgrade() {
    if (!user) {
      router.push('/login?next=/pricing');
      return;
    }
    alert('微信支付即将上线，敬请期待！');
  }

  function handleFreeStart() {
    if (user) {
      router.push('/');
    } else {
      router.push('/signup');
    }
  }

  const isPro = !loading && user?.subscription === 'pro';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingTop: 56 }}>
      <Nav activePath="/pricing" />

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 24px', minHeight: 'calc(100vh - 56px)' }}>
        <div style={{ maxWidth: 720, width: '100%' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 44, textAlign: 'center', marginBottom: 8, letterSpacing: '-1px' }}>
            简单透明的定价
          </h1>
          <p style={{ textAlign: 'center', color: 'var(--text2)', marginBottom: 56, fontSize: 16 }}>
            免费开始，按需升级
          </p>

          <div className="pricing-grid">
            {/* Free */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 32 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 12 }}>免费版</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 40, marginBottom: 4 }}>¥0</div>
              <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 28 }}>永久免费</div>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 32 }}>
                {['每月 3 次完整分析', '4 份专业文档', 'ROI 效益预测', '下载全部文档'].map((f) => (
                  <li key={f} style={{ fontSize: 14, color: 'var(--text2)', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ color: 'var(--green)' }}>✓</span> {f}
                  </li>
                ))}
              </ul>
              <button onClick={handleFreeStart} style={{ display: 'block', width: '100%', textAlign: 'center', padding: '11px', border: '1px solid var(--border2)', color: 'var(--text)', borderRadius: 6, fontSize: 14, fontWeight: 500, cursor: 'pointer', background: 'transparent', fontFamily: 'var(--font-body)' }}>
                免费开始
              </button>
            </div>

            {/* Pro */}
            <div style={{ background: 'var(--surface)', border: '2px solid var(--accent)', borderRadius: 12, padding: 32, position: 'relative' }}>
              <div style={{ position: 'absolute', top: 16, right: 16, fontFamily: 'var(--font-mono)', fontSize: 10, color: '#000', background: 'var(--accent)', padding: '3px 10px', borderRadius: 20 }}>
                推荐
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 12 }}>Pro 版</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 40, marginBottom: 4 }}>
                ¥99<span style={{ fontSize: 16, fontFamily: 'var(--font-body)', color: 'var(--text2)' }}>/月</span>
              </div>
              <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 28 }}>按月计费，随时取消</div>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 32 }}>
                {['无限次分析', '4 份专业文档', 'ROI 效益预测', '可分享报告链接', '优先 AI 响应速度'].map((f) => (
                  <li key={f} style={{ fontSize: 14, color: 'var(--text2)', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ color: 'var(--accent)' }}>✓</span> {f}
                  </li>
                ))}
              </ul>
              {isPro ? (
                <div style={{ display: 'block', width: '100%', textAlign: 'center', padding: '11px', background: 'var(--green)', color: '#fff', borderRadius: 6, fontSize: 14, fontWeight: 600 }}>
                  已订阅 Pro
                </div>
              ) : (
                <>
                  <button
                    onClick={handleUpgrade}
                    disabled={upgrading || loading}
                    aria-busy={upgrading}
                    style={{ display: 'block', width: '100%', textAlign: 'center', padding: '11px', background: upgrading || loading ? 'var(--border2)' : 'var(--accent)', color: '#000', borderRadius: 6, fontSize: 14, fontWeight: 600, cursor: upgrading || loading ? 'not-allowed' : 'pointer', border: 'none', fontFamily: 'var(--font-body)', opacity: upgrading || loading ? 0.7 : 1 }}
                  >
                    {upgrading ? '正在跳转...' : '升级到 Pro'}
                  </button>
                  {upgradeError && (
                    <p role="alert" style={{ fontSize: 12, color: 'var(--red)', marginTop: 10, textAlign: 'center' }}>
                      {upgradeError}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Feature Comparison Table */}
          <div style={{ marginTop: 80, maxWidth: 700, marginLeft: 'auto', marginRight: 'auto' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, textAlign: 'center', marginBottom: 32 }}>
              功能对比
            </h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border)' }}>
                  <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text2)', fontWeight: 500 }}>功能</th>
                  <th style={{ textAlign: 'center', padding: '12px 16px', color: 'var(--text2)', fontWeight: 500 }}>免费版</th>
                  <th style={{ textAlign: 'center', padding: '12px 16px', color: 'var(--accent)', fontWeight: 600 }}>Pro</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['每月分析次数', '3 次', '无限'],
                  ['专业分析报告', '4 份', '4 份'],
                  ['报告导出 (PDF/Markdown)', '✓', '✓'],
                  ['历史报告查看', '✓', '✓'],
                  ['分享链接', '—', '✓'],
                  ['优先生成速度', '—', '✓'],
                  ['Beta 工具（PPT/海报/Prompt）', '—', '✓'],
                  ['产品控制台', '—', '✓'],
                ].map(([feature, free, pro], i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '12px 16px', color: 'var(--text)' }}>{feature}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'center', color: free === '—' ? 'var(--muted)' : 'var(--text2)' }}>{free}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'center', color: pro === '—' ? 'var(--muted)' : 'var(--text)', fontWeight: 500 }}>{pro}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
