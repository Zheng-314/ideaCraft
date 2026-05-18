'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Nav } from '@/components/Nav';
import dynamic from 'next/dynamic';
import HowItWorks from '@/components/landing/HowItWorks';
import { BrainstormChat } from '@/components/landing/BrainstormChat';
import { AnimatePresence } from 'framer-motion';
import { useTrack } from '@/lib/analytics/useTrack';

const LandingExamples = dynamic(() => import('@/components/landing/LandingExamples'), {
  loading: () => <div style={{ height: 400 }} />,
});

const DEMO_IDEAS = [
  '一个帮宠物主人在线问诊的 AI 兽医助手',
  '面向中小企业的零代码小程序搭建平台',
  '用 AI 帮设计师自动生成品牌配色方案的工具',
  '一个让大学生组队打比赛的社交平台',
  '帮餐饮店做智能库存管理的 SaaS 系统',
  '一个 AI 驱动的简历优化和面试模拟平台',
  '面向自由职业者的发票和税务管理工具',
  '用 AI 帮家长生成个性化儿童学习计划的 App',
];

export default function LandingPage() {
  const track = useTrack();
  const [idea, setIdea] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'validating' | 'creating' | 'redirecting'>('idle');
  const [mode, setMode] = useState<'analyze' | 'brainstorm'>('analyze');
  const [showBrainstorm, setShowBrainstorm] = useState(false);
  const router = useRouter();

  useEffect(() => { track('page_view', { page: 'landing' }); }, [track]);

  function handleAnalyze() {
    if (!idea.trim()) { setError('请先输入你的产品想法'); return; }
    if (idea.trim().length < 10) { setError('描述太短了，请多说几句'); return; }
    startAnalysis(idea);
  }

  function handleBrainstormToggle() {
    if (!idea.trim()) { setError('请先输入你的产品想法'); return; }
    if (idea.trim().length < 10) { setError('描述太短了，请多说几句'); return; }
    setError('');
    setShowBrainstorm(true);
  }

  function handleBrainstormComplete(refinedIdea: string) {
    setIdea(refinedIdea);
    setShowBrainstorm(false);
    startAnalysis(refinedIdea);
  }

  async function startAnalysis(ideaText: string) {
    setLoading(true);
    setError('');
    setPhase('validating');

    const vRes = await fetch('/api/analyze/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idea: ideaText }),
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
        body: JSON.stringify({ content: ideaText }),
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
      sessionStorage.setItem(`anon_idea_${tempId}`, ideaText);
      await new Promise(r => setTimeout(r, 600));
      router.push(`/workspace/${tempId}`);
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Nav />

      {phase !== 'idle' && <GeneratingOverlay phase={phase} idea={idea} />}

      {/* Hero */}
      <section style={{
        minHeight: 'calc(100vh - 56px)', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', padding: '60px 24px 80px',
        position: 'relative',
      }}>
        {/* Subtle warm gradient bg */}
        <div style={{
          position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)',
          width: '100%', maxWidth: 1200, height: '100%',
          background: 'radial-gradient(ellipse 60% 50% at 50% 30%, rgba(168,114,42,0.04) 0%, transparent 100%)',
          pointerEvents: 'none',
        }} />

        <div style={{ maxWidth: 640, width: '100%', position: 'relative', zIndex: 1, textAlign: 'center' }}>
          {/* Badge */}
          <div className="fade-in-up" style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '5px 14px', border: '1px solid var(--border2)', borderRadius: 20,
            fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text2)',
            marginBottom: 36, letterSpacing: '0.04em',
          }}>
            <span style={{
              width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)',
              display: 'inline-block', animation: 'pulse-dot 2s infinite',
            }} />
            免费体验 · 无需注册
          </div>

          {/* Slogan */}
          <h1 className="fade-in-up" style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(32px, 5.5vw, 56px)', lineHeight: 1.2,
            letterSpacing: '-0.5px', marginBottom: 16, color: 'var(--text)',
          }}>
            每一个想法，<br />都值得<span style={{ color: 'var(--accent)', fontStyle: 'italic' }}>沉淀</span>
          </h1>

          <p className="fade-in-up" style={{
            fontSize: 16, color: 'var(--text2)', marginBottom: 40,
            maxWidth: 460, margin: '0 auto 40px', lineHeight: 1.75,
          }}>
            输入你的产品想法，AI 帮你生成市场分析、<br />商业模式、技术方案和利润预测
          </p>

          {/* Input card */}
          <div className="fade-in-up" style={{
            background: 'var(--surface)', border: '1px solid var(--border2)',
            borderRadius: 12, overflow: 'hidden', textAlign: 'left',
            boxShadow: '0 4px 24px rgba(0,0,0,0.04)',
          }}>
            <textarea
              value={idea}
              onChange={(e) => { setIdea(e.target.value); setError(''); }}
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) mode === 'analyze' ? handleAnalyze() : handleBrainstormToggle(); }}
              placeholder="描述你的产品想法...&#10;例如：一个帮助独立开发者管理客户的 CRM 工具"
              maxLength={1000}
              rows={4}
              style={{
                width: '100%', padding: '20px 24px', background: 'transparent',
                color: 'var(--text)', fontSize: 15, lineHeight: 1.7,
                border: 'none', outline: 'none', resize: 'none',
                fontFamily: 'var(--font-body)',
              }}
            />

            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '12px 16px', borderTop: '1px solid var(--border)', background: 'var(--surface2)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)' }}>
                  {idea.length}/1000
                </span>
                <div style={{ display: 'flex', border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden' }}>
                  <button onClick={() => setMode('analyze')} style={{
                    padding: '4px 10px', fontSize: 11, border: 'none', cursor: 'pointer',
                    fontFamily: 'var(--font-mono)', letterSpacing: '.02em',
                    background: mode === 'analyze' ? 'var(--accent)' : 'transparent',
                    color: mode === 'analyze' ? '#000' : 'var(--muted)',
                    fontWeight: mode === 'analyze' ? 600 : 400,
                    transition: 'all .15s',
                  }}>直接分析</button>
                  <button onClick={() => setMode('brainstorm')} style={{
                    padding: '4px 10px', fontSize: 11, border: 'none', cursor: 'pointer',
                    fontFamily: 'var(--font-mono)', letterSpacing: '.02em',
                    background: mode === 'brainstorm' ? 'var(--accent)' : 'transparent',
                    color: mode === 'brainstorm' ? '#000' : 'var(--muted)',
                    fontWeight: mode === 'brainstorm' ? 600 : 400,
                    borderLeft: '1px solid var(--border)',
                    transition: 'all .15s',
                  }}>头脑风暴</button>
                </div>
              </div>
              <button
                onClick={mode === 'analyze' ? handleAnalyze : handleBrainstormToggle}
                disabled={loading}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '10px 28px',
                  background: loading ? 'var(--border2)' : 'var(--accent)',
                  color: '#000', borderRadius: 8, fontSize: 13, fontWeight: 600,
                  letterSpacing: '0.02em', cursor: loading ? 'not-allowed' : 'pointer',
                  border: 'none', fontFamily: 'var(--font-body)', transition: 'all 0.2s',
                }}
              >
                {loading ? '分析中...' : mode === 'analyze' ? '开始分析 →' : '开始头脑风暴 →'}
              </button>
            </div>
          </div>

          {/* Brainstorm panel */}
          <AnimatePresence>
            {showBrainstorm && (
              <div style={{ marginTop: 16, textAlign: 'left' }}>
                <BrainstormChat
                  initialIdea={idea}
                  onComplete={handleBrainstormComplete}
                  onCancel={() => setShowBrainstorm(false)}
                />
              </div>
            )}
          </AnimatePresence>

          {/* Error */}
          {error && (
            <p style={{ fontSize: 13, color: 'var(--red)', marginTop: 12, textAlign: 'left' }}>
              {error}
            </p>
          )}

          {/* Demo ideas */}
          <div className="fade-in-up" style={{ marginTop: 24 }}>
            <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 10, textAlign: 'center' }}>
              没有想法？选一个试试
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
              {DEMO_IDEAS.map((d, i) => (
                <button key={i} onClick={() => setIdea(d)} style={{
                  fontSize: 12, color: idea === d ? '#000' : 'var(--text2)',
                  background: idea === d ? 'var(--accent)' : 'var(--surface)',
                  border: `1px solid ${idea === d ? 'var(--accent)' : 'var(--border)'}`,
                  borderRadius: 20, padding: '6px 14px', cursor: 'pointer',
                  fontFamily: 'var(--font-body)', transition: 'all .15s',
                  maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                }}>
                  {d.length > 18 ? d.slice(0, 18) + '…' : d}
                </button>
              ))}
            </div>
          </div>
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
    }}>
      <div style={{ position: 'relative', width: 72, height: 72, marginBottom: 36 }}>
        <div style={{
          position: 'absolute', inset: 0,
          border: '2px solid var(--border)', borderTopColor: 'var(--accent)',
          borderRadius: '50%', animation: 'spin-ring 1s linear infinite',
        }} />
        <div style={{
          position: 'absolute', inset: 8,
          border: '2px solid transparent', borderBottomColor: 'var(--accent)',
          borderRadius: '50%', animation: 'spin-ring 1.5s linear infinite reverse',
        }} />
        <div style={{
          position: 'absolute', inset: 18,
          border: '1.5px solid transparent', borderRightColor: 'var(--accent)',
          borderRadius: '50%', animation: 'spin-ring 2s linear infinite', opacity: 0.6,
        }} />
        <div style={{
          position: 'absolute', top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)',
          animation: 'pulse-dot 1.5s ease-in-out infinite',
        }} />
      </div>

      <div style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
        {PHASE_STEPS.map((s, i) => (
          <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{
              width: 6, height: 6, borderRadius: '50%',
              background: i <= currentStep ? 'var(--accent)' : 'var(--border2)',
              animation: i === currentStep ? 'pulse-dot 1.5s ease-in-out infinite' : undefined,
              transition: 'background 0.3s',
            }} />
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: 10,
              color: i <= currentStep ? 'var(--accent)' : 'var(--muted)',
              letterSpacing: '0.05em', transition: 'color 0.3s',
            }}>{PHASE_LABELS[s]}</span>
          </div>
        ))}
      </div>

      <p style={{
        fontSize: 13, color: 'var(--text2)', lineHeight: 1.6, textAlign: 'center',
        opacity: visible ? 1 : 0, transition: 'opacity 0.3s ease',
        maxWidth: 320, minHeight: 24,
      }}>
        {tips[tipIndex]}
      </p>

      <p style={{
        fontSize: 11, color: 'var(--muted)', marginTop: 16, maxWidth: 360,
        textAlign: 'center', lineHeight: 1.5,
        display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
      }}>
        &ldquo;{idea.trim().slice(0, 80)}{idea.trim().length > 80 ? '...' : ''}&rdquo;
      </p>
    </div>
  );
}
