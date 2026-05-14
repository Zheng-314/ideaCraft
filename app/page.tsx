'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Nav } from '@/components/Nav';
import dynamic from 'next/dynamic';
import HowItWorks from '@/components/landing/HowItWorks';

const LandingExamples = dynamic(() => import('@/components/landing/LandingExamples'), {
  loading: () => <div style={{ height: 400 }} />,
});

const DEMO_IDEA = '一个帮助 vibe coders 在写代码前先分析需求的 AI 工具——用户输入想法，AI 生成完整的需求文档、市场分析和技术方案';

export default function LandingPage() {
  const [idea, setIdea] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'validating' | 'creating' | 'redirecting'>('idle');
  const router = useRouter();

  const phaseMessages: Record<string, string[]> = {
    validating: ['正在理解你的想法...', 'AI 正在评估可行性...'],
    creating: ['正在创建分析任务...', '准备生成专业报告...'],
    redirecting: ['即将进入工作台...', '正在加载分析环境...'],
  };

  useEffect(() => {
    if (phase === 'idle') return;
    const msgs = phaseMessages[phase] || ['处理中...'];
    // Auto-advance text
  }, [phase]);

  async function handleAnalyze() {
    if (!idea.trim()) { setError('请先输入你的产品想法'); return; }
    if (idea.trim().length < 10) { setError('描述太短了，请多说几句'); return; }

    setLoading(true);
    setError('');
    setPhase('validating');

    const vRes = await fetch('/api/analyze/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idea }),
    });
    const vData = await vRes.json();
    if (!vData.valid) {
      setError(vData.reason || '请输入有效的产品想法');
      setLoading(false);
      setPhase('idle');
      return;
    }

    setPhase('creating');
    const userRes = await fetch('/api/auth/user');
    const userData = await userRes.json();

    if (userData.user) {
      const res = await fetch('/api/ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: idea }),
      });

      if (res.status === 402) { setPhase('idle'); router.push('/pricing'); return; }
      if (!res.ok) { setError('出错了，请重试'); setLoading(false); setPhase('idle'); return; }

      const data = await res.json();
      setPhase('redirecting');
      await new Promise(r => setTimeout(r, 600));
      router.push(`/workspace/${data.id}`);
    } else {
      setPhase('redirecting');
      const tempId = 'anon_' + Date.now().toString(36);
      sessionStorage.setItem(`anon_idea_${tempId}`, idea);
      await new Promise(r => setTimeout(r, 600));
      router.push(`/workspace/${tempId}`);
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingTop: 56 }}>
      <Nav />

      {/* Loading overlay */}
      {phase !== 'idle' && <GeneratingOverlay phase={phase} idea={idea} />}

      <section style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 24px 60px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)', backgroundSize: '60px 60px', opacity: 0.6, pointerEvents: 'none' }} />

        <div style={{ maxWidth: 680, width: '100%', position: 'relative', zIndex: 1 }}>
          <div className="fade-in-up" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '5px 12px', border: '1px solid var(--border2)', borderRadius: 20, fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text2)', marginBottom: 32, letterSpacing: '0.05em' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)', display: 'inline-block', animation: 'pulse-dot 2s infinite' }} />
            AI 想法分析引擎 · Beta
          </div>

          <h1 className="fade-in-up" style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(36px, 6vw, 64px)', lineHeight: 1.1, letterSpacing: '-1px', marginBottom: 16 }}>
            先想清楚，<br /><em style={{ fontStyle: 'italic', color: 'var(--accent)' }}>再写代码</em>
          </h1>

          <p className="fade-in-up" style={{ fontSize: 16, color: 'var(--text2)', marginBottom: 48, maxWidth: 520, lineHeight: 1.7 }}>
            把你的产品想法告诉 IdeaCraft，我们会生成一份完整的专业分析报告——需求、市场、用户、技术、商业化，一次搞定。
          </p>

          <div className="fade-in-up" style={{ background: 'var(--surface)', border: '1px solid var(--border2)', borderRadius: 8, overflow: 'hidden' }}>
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
          </div>

          <p className="fade-in-up" style={{ marginTop: 20, fontSize: 12, color: 'var(--muted)', textAlign: 'center' }}>
            已有 1,200+ 位独立开发者使用 IdeaCraft
          </p>

          {error && (
            <p style={{ fontSize: 13, color: 'var(--red)', marginTop: 12, paddingLeft: 4 }}>
              ⚠ {error}
            </p>
          )}

          <p className="fade-in-up" style={{ marginTop: 16, fontSize: 12, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 8 }}>
            没有想法？{' '}
            <button onClick={() => setIdea(DEMO_IDEA)} style={{ fontSize: 12, color: 'var(--accent)', textDecoration: 'underline', textUnderlineOffset: 3, background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)' }}>
              加载演示想法
            </button>
          </p>
        </div>
      </section>

      <HowItWorks />

      <LandingExamples />
    </div>
  );
}

const PHASE_LABELS: Record<string, string> = {
  validating: '验证想法',
  creating: '创建分析',
  redirecting: '准备就绪',
};

const PHASE_STEPS = ['validating', 'creating', 'redirecting'];

function GeneratingOverlay({ phase, idea }: { phase: string; idea: string }) {
  const [tipIndex, setTipIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  const tips = [
    '正在分析你的想法可行性...',
    'AI 正在构建分析框架...',
    '准备生成 5 份专业报告...',
    '即将为你呈现完整的产品分析...',
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setTipIndex(i => (i + 1) % tips.length);
        setVisible(true);
      }, 300);
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  const currentStep = PHASE_STEPS.indexOf(phase);

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 200,
      background: 'var(--bg)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      animation: 'fadeInUp 0.4s ease forwards',
    }}>
      {/* Animated rings */}
      <div style={{ position: 'relative', width: 80, height: 80, marginBottom: 40 }}>
        <div style={{
          position: 'absolute', inset: 0,
          border: '2px solid var(--border)',
          borderTopColor: 'var(--accent)',
          borderRadius: '50%',
          animation: 'spin-ring 1s linear infinite',
        }} />
        <div style={{
          position: 'absolute', inset: 8,
          border: '2px solid transparent',
          borderBottomColor: 'var(--accent)',
          borderRadius: '50%',
          animation: 'spin-ring 1.5s linear infinite reverse',
        }} />
        <div style={{
          position: 'absolute', inset: 18,
          border: '1.5px solid transparent',
          borderRightColor: 'var(--accent)',
          borderRadius: '50%',
          animation: 'spin-ring 2s linear infinite',
          opacity: 0.6,
        }} />
        {/* Center dot */}
        <div style={{
          position: 'absolute', top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 8, height: 8, borderRadius: '50%',
          background: 'var(--accent)',
          animation: 'pulse-dot 1.5s ease-in-out infinite',
        }} />
      </div>

      {/* Phase steps */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 28 }}>
        {PHASE_STEPS.map((s, i) => (
          <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{
              width: 6, height: 6, borderRadius: '50%',
              background: i < currentStep ? 'var(--accent)' : i === currentStep ? 'var(--accent)' : 'var(--border2)',
              animation: i === currentStep ? 'pulse-dot 1.5s ease-in-out infinite' : undefined,
              transition: 'background 0.3s',
            }} />
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: 10,
              color: i <= currentStep ? 'var(--accent)' : 'var(--muted)',
              letterSpacing: '0.05em',
              transition: 'color 0.3s',
            }}>
              {PHASE_LABELS[s]}
            </span>
          </div>
        ))}
      </div>

      {/* Rotating tips */}
      <p style={{
        fontSize: 13, color: 'var(--text2)', lineHeight: 1.6, textAlign: 'center',
        opacity: visible ? 1 : 0, transition: 'opacity 0.3s ease',
        maxWidth: 320, minHeight: 24,
      }}>
        {tips[tipIndex]}
      </p>

      {/* Idea preview */}
      <p style={{
        fontSize: 11, color: 'var(--muted)', marginTop: 20, maxWidth: 360,
        textAlign: 'center', lineHeight: 1.5,
        display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
      }}>
        &ldquo;{idea.trim().slice(0, 80)}{idea.trim().length > 80 ? '...' : ''}&rdquo;
      </p>
    </div>
  );
}
