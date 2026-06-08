'use client';

import { Nav } from '@/components/Nav';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { useTrack } from '@/lib/analytics/useTrack';
import { PaymentModal } from '@/components/payment/PaymentModal';
import { CREDIT_PACKS, PRO_PLAN, formatPrice } from '@/lib/utils/pricing';

interface User {
  id: string;
  email: string;
  subscription: 'free' | 'pro';
  credits: number;
}

export default function PricingPage() {
  const router = useRouter();
  const track = useTrack();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // 支付弹窗状态
  const [paymentTarget, setPaymentTarget] = useState<{
    productId: string;
    label: string;
    priceDisplay: string;
  } | null>(null);

  useEffect(() => { track('page_view', { page: 'pricing' }); }, [track]);

  useEffect(() => {
    fetch('/api/auth/user')
      .then(res => res.json())
      .then(data => {
        setUser(data.user);
        setLoading(false);
      });
  }, []);

  function handleBuy(productId: string, label: string, priceCents: number) {
    if (!user) {
      router.push('/login?next=/pricing');
      return;
    }
    setPaymentTarget({
      productId,
      label,
      priceDisplay: formatPrice(priceCents),
    });
  }

  function handlePaymentSuccess() {
    // 刷新用户状态
    fetch('/api/auth/user')
      .then(res => res.json())
      .then(data => setUser(data.user));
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
        <div style={{ maxWidth: 960, width: '100%' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 44, textAlign: 'center', marginBottom: 8, letterSpacing: '-1px' }}>
            简单透明的定价
          </h1>
          <p style={{ textAlign: 'center', color: 'var(--text2)', marginBottom: 56, fontSize: 16 }}>
            免费开始，按需升级
          </p>

          {/* ── Free + Pro 对比 ── */}
          <div className="pricing-grid">
            {/* Free */}
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 32 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 12 }}>免费版</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 40, marginBottom: 4 }}>¥0</div>
              <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 28 }}>永久免费</div>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 32 }}>
                {['每月 3 次完整分析', '5 份专业文档', '产品总览（免费可见）', 'ROI 效益预测'].map((f) => (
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
                {['无限次分析', '5 份专业文档', '可分享报告链接', '优先 AI 响应速度', 'Beta 工具（PPT/海报/Prompt）', '产品控制台'].map((f) => (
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
                <button
                  onClick={() => handleBuy(PRO_PLAN.id, PRO_PLAN.label, PRO_PLAN.price)}
                  disabled={loading}
                  style={{
                    display: 'block', width: '100%', textAlign: 'center', padding: '11px',
                    background: loading ? 'var(--border2)' : 'var(--accent)',
                    color: '#000', borderRadius: 6, fontSize: 14, fontWeight: 600,
                    cursor: loading ? 'not-allowed' : 'pointer', border: 'none',
                    fontFamily: 'var(--font-body)', opacity: loading ? 0.7 : 1,
                  }}
                >
                  升级到 Pro
                </button>
              )}
            </div>
          </div>

          {/* ── 次数包 ── */}
          <div style={{ marginTop: 64 }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, textAlign: 'center', marginBottom: 8 }}>
              分析次数包
            </h3>
            <p style={{ textAlign: 'center', color: 'var(--text2)', fontSize: 14, marginBottom: 32 }}>
              不想订阅？按需购买分析次数，永不过期
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, maxWidth: 760, margin: '0 auto' }}>
              {CREDIT_PACKS.map((pack) => (
                <div
                  key={pack.id}
                  style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    padding: 24,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, color: 'var(--text)' }}>
                    {pack.credits} 次
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, color: 'var(--accent)' }}>
                    {formatPrice(pack.price)}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                    {formatPrice(Math.round(pack.price / pack.credits))}/次
                  </div>
                  <button
                    onClick={() => handleBuy(pack.id, pack.label, pack.price)}
                    disabled={loading}
                    style={{
                      width: '100%', padding: '9px 16px',
                      border: '1px solid var(--accent)',
                      color: 'var(--accent)',
                      borderRadius: 6, fontSize: 13, fontWeight: 600,
                      cursor: loading ? 'not-allowed' : 'pointer',
                      background: 'transparent',
                      fontFamily: 'var(--font-body)',
                      marginTop: 4,
                    }}
                  >
                    购买
                  </button>
                </div>
              ))}
            </div>
            {user && user.credits > 0 && (
              <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text2)', marginTop: 16 }}>
                当前剩余次数包额度：<strong>{user.credits}</strong> 次
              </p>
            )}
          </div>

          {/* ── 功能对比表 ── */}
          <div style={{ marginTop: 80, maxWidth: 700, marginLeft: 'auto', marginRight: 'auto' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, textAlign: 'center', marginBottom: 32 }}>
              功能对比
            </h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border)' }}>
                  <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text2)', fontWeight: 500 }}>功能</th>
                  <th style={{ textAlign: 'center', padding: '12px 16px', color: 'var(--text2)', fontWeight: 500 }}>免费版</th>
                  <th style={{ textAlign: 'center', padding: '12px 16px', color: 'var(--accent)', fontWeight: 600 }}>Pro / 次数包</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['每月分析次数', '3 次', '无限 (Pro) / 按次扣减'],
                  ['专业分析报告', '5 份', '5 份'],
                  ['产品总览（免费查看）', '✓', '✓'],
                  ['报告导出 (PDF/Markdown)', '✓', '✓'],
                  ['历史报告查看', '✓', '✓'],
                  ['分享链接', '—', '✓ (Pro)'],
                  ['优先生成速度', '—', '✓ (Pro)'],
                  ['Beta 工具（PPT/海报/Prompt）', '—', '✓ (Pro)'],
                  ['产品控制台', '—', '✓ (Pro)'],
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

      {/* 支付弹窗 */}
      {paymentTarget && (
        <PaymentModal
          productId={paymentTarget.productId}
          label={paymentTarget.label}
          priceDisplay={paymentTarget.priceDisplay}
          onClose={() => setPaymentTarget(null)}
          onSuccess={handlePaymentSuccess}
        />
      )}
    </div>
  );
}
