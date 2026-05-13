'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Nav } from '@/components/Nav';
import LandingExamples from '@/components/landing/LandingExamples';
import HowItWorks from '@/components/landing/HowItWorks';

const DEMO_IDEA = '一个帮助 vibe coders 在写代码前先分析需求的 AI 工具——用户输入想法，AI 生成完整的需求文档、市场分析和技术方案';
const SPRING_STAGGER = { type: 'spring', stiffness: 260, damping: 28 } as const;

export default function LandingPage() {
  const [idea, setIdea] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleAnalyze() {
    if (!idea.trim()) { setError('请先输入你的产品想法'); return; }
    if (idea.trim().length < 10) { setError('描述太短了，请多说几句'); return; }

    setLoading(true);
    setError('');

    const vRes = await fetch('/api/analyze/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idea }),
    });
    const vData = await vRes.json();
    if (!vData.valid) {
      setError(vData.reason || '请输入有效的产品想法');
      setLoading(false);
      return;
    }

    // Check if user is logged in
    const userRes = await fetch('/api/auth/user');
    const userData = await userRes.json();

    if (userData.user) {
      // Logged in: original flow
      const res = await fetch('/api/ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: idea }),
      });

      if (res.status === 402) { router.push('/pricing'); return; }
      if (!res.ok) { setError('出错了，请重试'); setLoading(false); return; }

      const data = await res.json();
      router.push(`/workspace/${data.id}`);
    } else {
      // Anonymous: generate temp ID, store in sessionStorage
      const tempId = 'anon_' + Date.now().toString(36);
      sessionStorage.setItem(`anon_idea_${tempId}`, idea);
      router.push(`/workspace/${tempId}`);
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingTop: 56 }}>
      <Nav />

      <section style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 24px 60px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)', backgroundSize: '60px 60px', opacity: 0.6, pointerEvents: 'none' }} />

        <div style={{ maxWidth: 680, width: '100%', position: 'relative', zIndex: 1 }}>
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING_STAGGER, delay: 0 }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '5px 12px', border: '1px solid var(--border2)', borderRadius: 20, fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text2)', marginBottom: 32, letterSpacing: '0.05em' }}
          >
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)', display: 'inline-block', animation: 'pulse-dot 2s infinite' }} />
            AI 想法分析引擎 · Beta
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING_STAGGER, delay: 0.06 }}
            style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(36px, 6vw, 64px)', lineHeight: 1.1, letterSpacing: '-1px', marginBottom: 16 }}
          >
            先想清楚，<br /><em style={{ fontStyle: 'italic', color: 'var(--accent)' }}>再写代码</em>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING_STAGGER, delay: 0.12 }}
            style={{ fontSize: 16, color: 'var(--text2)', marginBottom: 48, maxWidth: 520, lineHeight: 1.7 }}
          >
            把你的产品想法告诉 IdeaCraft，我们会生成一份完整的专业分析报告——需求、市场、用户、技术、商业化，一次搞定。
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING_STAGGER, delay: 0.18 }}
            style={{ background: 'var(--surface)', border: '1px solid var(--border2)', borderRadius: 8, overflow: 'hidden' }}
          >
            <textarea
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleAnalyze(); }}
              placeholder="描述你的产品想法... 例如：一个帮助独立开发者管理客户的 CRM 工具"
              maxLength={1000}
              rows={4}
              style={{ width: '100%', padding: 20, background: 'transparent', color: 'var(--text)', fontSize: 15, lineHeight: 1.7, border: 'none', outline: 'none', resize: 'none', fontFamily: 'var(--font-body)' }}
            />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderTop: '1px solid var(--border)', background: 'var(--surface2)' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)' }}>{idea.length} / 1000</span>
              <button
                onClick={handleAnalyze}
                disabled={loading}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 24px', background: loading ? 'var(--border2)' : 'var(--accent)', color: '#000', borderRadius: 4, fontSize: 13, fontWeight: 600, letterSpacing: '0.02em', cursor: loading ? 'not-allowed' : 'pointer', border: 'none', fontFamily: 'var(--font-body)', transition: 'all 0.2s' }}
              >
                {loading ? '分析中...' : '开始分析 →'}
              </button>
            </div>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            style={{ marginTop: 20, fontSize: 12, color: 'var(--muted)', textAlign: 'center' }}
          >
            已有 1,200+ 位独立开发者使用 IdeaCraft
          </motion.p>

          {error && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ fontSize: 13, color: 'var(--red)', marginTop: 12, paddingLeft: 4 }}>
              ⚠ {error}
            </motion.p>
          )}

          <motion.p
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
            style={{ marginTop: 16, fontSize: 12, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 8 }}
          >
            没有想法？{' '}
            <button onClick={() => setIdea(DEMO_IDEA)} style={{ fontSize: 12, color: 'var(--accent)', textDecoration: 'underline', textUnderlineOffset: 3, background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)' }}>
              加载演示想法
            </button>
          </motion.p>
        </div>
      </section>

      <HowItWorks />

      <LandingExamples />
    </div>
  );
}
