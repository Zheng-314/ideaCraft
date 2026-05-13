'use client';

import { buildDecisionCard } from '@/lib/utils/decision-card';

interface DecisionCardProps {
  ideaText: string;
}

export function DecisionCard({ ideaText }: DecisionCardProps) {
  const card = buildDecisionCard(ideaText);
  const scoreColor =
    card.verdict === 'GO' ? 'var(--green)' : card.verdict === 'MAYBE' ? 'var(--doc5)' : 'var(--red)';

  return (
    <section
      style={{
        marginBottom: 24,
        padding: 24,
        border: '1px solid var(--border)',
        borderRadius: 12,
        background: 'linear-gradient(135deg, var(--surface) 0%, var(--surface2) 100%)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start', marginBottom: 18 }}>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', letterSpacing: '0.08em', marginBottom: 8 }}>
            DECISION CARD
          </div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, letterSpacing: '-0.4px', marginBottom: 8 }}>
            先给结论，再看分析
          </h2>
          <p style={{ color: 'var(--text2)', lineHeight: 1.7 }}>
            {card.oneLiner}
          </p>
        </div>
        <div style={{ minWidth: 112, textAlign: 'center', padding: '14px 12px', borderRadius: 12, background: 'var(--surface)', border: '1px solid var(--border2)' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 34, color: scoreColor, lineHeight: 1 }}>
            {card.score}
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', marginTop: 6 }}>
            {card.verdict}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        <CardItem label="目标用户" value={card.targetUser} />
        <CardItem label="市场信号" value={card.marketSignal} />
        <CardItem label="最大风险" value={card.mainRisk} />
        <CardItem label="现在第一步" value={card.firstStep} accent />
      </div>
    </section>
  );
}

function CardItem({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div
      style={{
        padding: 16,
        borderRadius: 10,
        border: `1px solid ${accent ? 'var(--accent)' : 'var(--border)'}`,
        background: accent ? 'var(--accent-dim)' : 'var(--surface)',
      }}
    >
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', marginBottom: 8 }}>
        {label}
      </div>
      <div style={{ color: 'var(--text)', lineHeight: 1.65 }}>
        {value}
      </div>
    </div>
  );
}
