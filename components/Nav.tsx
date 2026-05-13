'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface User {
  id: string;
  email: string;
  subscription: 'free' | 'pro';
}

interface NavProps {
  activePath?: string;
}

// Module-level cache to avoid duplicate fetches across Nav remounts
let cachedUser: User | null | undefined = undefined;
let fetchPromise: Promise<void> | null = null;

function fetchUser(): Promise<void> {
  if (fetchPromise) return fetchPromise;
  fetchPromise = fetch('/api/auth/user')
    .then(res => res.json())
    .then(data => { cachedUser = data.user ?? null; })
    .catch(() => { cachedUser = null; })
    .finally(() => { fetchPromise = null; });
  return fetchPromise;
}

export function Nav({ activePath }: NavProps) {
  const [user, setUser] = useState<User | null>(cachedUser ?? null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    fetchUser().then(() => setUser(cachedUser ?? null));
    // Also refetch on window focus (catches login redirects)
    const onFocus = () => { fetchUser().then(() => setUser(cachedUser ?? null)); };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  async function handleSignOut() {
    await fetch('/api/auth/logout', { method: 'POST' });
    cachedUser = null;
    setUser(null);
    setMenuOpen(false);
    window.location.href = '/';
  }

  const email = user?.email ?? '';
  const initial = email.charAt(0).toUpperCase();

  const mobileLinkStyle: React.CSSProperties = {
    display: 'block', padding: '14px 0', fontSize: 15, color: 'var(--text)',
    textDecoration: 'none', borderBottom: '1px solid var(--border)',
  };

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
      height: 56, borderBottom: '1px solid var(--border)',
      background: 'var(--bg)', display: 'flex', alignItems: 'center',
      padding: '0 32px', gap: 24,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
        <Link href="/" style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--text)', letterSpacing: '-0.5px', textDecoration: 'none', flexShrink: 0 }}>
          Idea<span style={{ color: 'var(--accent)' }}>Craft</span>
        </Link>

        <div className="nav-links" style={{ marginLeft: 'auto', display: 'flex', gap: 4, alignItems: 'center' }}>
        {/* 分析新想法 CTA */}
        <Link
          href="/"
          style={{
            padding: '6px 14px', borderRadius: 6, fontSize: 13, fontWeight: 600,
            color: activePath === '/' ? 'var(--accent)' : 'var(--text2)',
            background: activePath === '/' ? 'var(--accent-dim)' : 'transparent',
            textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6,
            border: activePath === '/' ? '1px solid rgba(168,114,42,0.25)' : '1px solid transparent',
            transition: 'all 0.15s',
          }}
          onMouseEnter={e => {
            if (activePath !== '/') {
              e.currentTarget.style.color = 'var(--text)';
              e.currentTarget.style.background = 'var(--surface2)';
            }
          }}
          onMouseLeave={e => {
            if (activePath !== '/') {
              e.currentTarget.style.color = 'var(--text2)';
              e.currentTarget.style.background = 'transparent';
            }
          }}
        >
          <span style={{ fontSize: 15, lineHeight: 1 }}>◎</span>
          分析新想法
        </Link>

        {user && (
          <Link href="/library" style={{ padding: '6px 14px', borderRadius: 4, fontSize: 13, color: activePath === '/library' ? 'var(--text)' : 'var(--text2)', background: activePath === '/library' ? 'var(--surface2)' : 'transparent', textDecoration: 'none' }}>
            我的想法库
          </Link>
        )}
        <Link href="/pricing" style={{ padding: '6px 14px', borderRadius: 4, fontSize: 13, color: activePath === '/pricing' ? 'var(--text)' : 'var(--text2)', textDecoration: 'none' }}>
          定价
        </Link>

        {user ? (
          <div style={{ position: 'relative', marginLeft: 8 }}>
            <button
              onClick={() => setMenuOpen((v) => !v)}
              style={{
                width: 32, height: 32, borderRadius: '50%',
                background: 'var(--accent)', color: '#000',
                fontSize: 13, fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)',
              }}
            >
              {initial}
            </button>

            {menuOpen && (
              <>
                <div onClick={() => setMenuOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 10 }} />
                <div style={{
                  position: 'absolute', top: 40, right: 0, zIndex: 20,
                  background: 'var(--surface)', border: '1px solid var(--border)',
                  borderRadius: 8, minWidth: 200, boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
                  overflow: 'hidden',
                }}>
                  <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 2 }}>已登录</div>
                    <div style={{ fontSize: 13, color: 'var(--text)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{email}</div>
                  </div>
                  {user?.subscription !== 'pro' && (
                    <Link href="/pricing" onClick={() => setMenuOpen(false)} style={{ display: 'block', padding: '11px 16px', fontSize: 13, color: 'var(--accent)', fontWeight: 600, textDecoration: 'none', borderBottom: '1px solid var(--border)' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface2)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      升级 Pro
                    </Link>
                  )}
                  <button
                    onClick={handleSignOut}
                    style={{ display: 'block', width: '100%', textAlign: 'left', padding: '11px 16px', fontSize: 13, color: 'var(--red)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface2)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    退出登录
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <Link href="/login" style={{ padding: '7px 16px', background: 'var(--accent)', color: '#000', borderRadius: 4, fontSize: 13, fontWeight: 600, textDecoration: 'none', marginLeft: 8 }}>
            登录
          </Link>
        )}
      </div>

      {/* Mobile hamburger */}
      <button
        onClick={() => setMobileOpen(v => !v)}
        className="nav-hamburger"
        style={{
          display: 'none', alignItems: 'center', justifyContent: 'center',
          width: 32, height: 32, borderRadius: 6, background: 'none',
          border: '1px solid var(--border2)', cursor: 'pointer',
          fontSize: 16, color: 'var(--text2)', marginLeft: 'auto',
        }}
      >
        {mobileOpen ? '✕' : '☰'}
      </button>

      {/* Mobile menu */}
      {mobileOpen && (
        <div style={{
          position: 'fixed', top: 56, left: 0, right: 0, bottom: 0,
          background: 'var(--surface)', zIndex: 99,
          padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: 4,
          overflowY: 'auto',
        }}>
          <Link href="/" onClick={() => setMobileOpen(false)} style={mobileLinkStyle}>◎ 分析新想法</Link>
          {user && <Link href="/library" onClick={() => setMobileOpen(false)} style={mobileLinkStyle}>我的想法库</Link>}
          <Link href="/pricing" onClick={() => setMobileOpen(false)} style={mobileLinkStyle}>定价</Link>
          {user ? (
            <button onClick={() => { handleSignOut(); setMobileOpen(false); }} style={{ ...mobileLinkStyle, color: 'var(--red)', textAlign: 'left', width: '100%', fontFamily: 'var(--font-body)' }}>退出登录</button>
          ) : (
            <Link href="/login" onClick={() => setMobileOpen(false)} style={{ ...mobileLinkStyle, color: 'var(--accent)', fontWeight: 600 }}>登录</Link>
          )}
        </div>
      )}
      </div>
    </nav>
  );
}
