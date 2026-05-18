'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

function SignupForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const raw = searchParams.get('next') || '/';
  const next = raw.startsWith('/') && !raw.startsWith('//') ? raw : '/';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const text = await res.text();
      const data = text ? JSON.parse(text) : {};

      if (res.ok) {
        window.location.href = next;
      } else {
        setError(data.message || '注册失败');
        setLoading(false);
      }
    } catch {
      setError('网络错误，请重试');
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', padding: '24px' }}>
      <div style={{ width: '100%', maxWidth: '400px' }}>
        <a href="/" style={{ display: 'block', fontFamily: 'var(--font-display)', fontSize: '22px', color: 'var(--text)', marginBottom: '40px', textAlign: 'center' }}>
          Idea<span style={{ color: 'var(--accent)' }}>Craft</span>
        </a>

        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '32px' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '26px', marginBottom: '8px' }}>创建账户</h1>
          <p style={{ fontSize: '13px', color: 'var(--text2)', marginBottom: '28px' }}>免费开始，每月3次分析额度</p>

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text2)', marginBottom: '6px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>邮箱</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                style={{ width: '100%', padding: '10px 14px', border: '1px solid var(--border2)', borderRadius: '4px', background: 'var(--bg)', color: 'var(--text)', fontSize: '14px' }}
              />
            </div>
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text2)', marginBottom: '6px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>密码</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="最少8位"
                minLength={8}
                required
                style={{ width: '100%', padding: '10px 14px', border: '1px solid var(--border2)', borderRadius: '4px', background: 'var(--bg)', color: 'var(--text)', fontSize: '14px' }}
              />
            </div>

            {error && (
              <p style={{ fontSize: '13px', color: 'var(--red)', marginBottom: '16px' }}>{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{ width: '100%', padding: '11px', background: 'var(--accent)', color: '#000', borderRadius: '4px', fontSize: '14px', fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}
            >
              {loading ? '注册中...' : '免费注册'}
            </button>
          </form>
        </div>

        <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '13px', color: 'var(--text2)' }}>
          已有账户？{' '}
          <Link href="/login" style={{ color: 'var(--accent)' }}>登录</Link>
        </p>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense>
      <SignupForm />
    </Suspense>
  );
}
