const STEPS = [
  { icon: '◎', title: '输入想法', desc: '用一句话描述你的产品想法' },
  { icon: '◈', title: 'AI 深度分析', desc: '4 份专业报告同时生成，实时可见' },
  { icon: '◇', title: '获得洞察', desc: '产品洞察、商业化、技术方案、利润预测' },
];

export default function HowItWorks() {
  return (
    <section style={{ padding: '80px 24px', maxWidth: 900, margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: 48 }}>
        <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', letterSpacing: '0.05em', marginBottom: 12 }}>
          3 步获得专业分析
        </p>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(24px, 3vw, 36px)', lineHeight: 1.2, letterSpacing: '-0.5px' }}>
          简单三步，想清楚再动手
        </h2>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 32 }}>
        {STEPS.map((step, i) => (
          <div key={i} style={{ textAlign: 'center' }}>
            <div style={{
              width: 48, height: 48, borderRadius: 12,
              background: 'var(--surface)', border: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px', fontSize: 20, color: 'var(--accent)',
            }}>
              {step.icon}
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--muted)', letterSpacing: '0.1em', marginBottom: 6 }}>
              STEP {String(i + 1).padStart(2, '0')}
            </div>
            <h3 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)', margin: '0 0 6px' }}>{step.title}</h3>
            <p style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.6, margin: 0 }}>{step.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
