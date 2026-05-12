'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

const EXAMPLES = [
  {
    id: 'ex1',
    idea: '一个帮助独立开发者在写代码前先分析需求的 AI 工具——用户输入想法，AI 生成完整的需求文档、市场分析和技术方案',
    tags: ['产品洞察', '商业化', '技术方案', '利润预测'],
    date: '2026-04',
  },
  {
    id: 'ex2',
    idea: '面向中小餐饮店的智能库存管理系统，通过 AI 预测食材消耗量，自动下单补货，减少浪费',
    tags: ['产品洞察', '商业化', '技术方案', '利润预测'],
    date: '2026-04',
  },
  {
    id: 'ex3',
    idea: '一个让用户通过语音记录日常生活，AI 自动生成图文日记的 App，支持情绪分析和月度回顾',
    tags: ['产品洞察', '商业化', '技术方案', '利润预测'],
    date: '2026-05',
  },
];

export default function LandingExamples() {
  const router = useRouter();

  return (
    <section style={{ padding: '100px 24px', maxWidth: 1100, margin: '0 auto' }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.5 }}
        style={{ textAlign: 'center', marginBottom: 56 }}
      >
        <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', letterSpacing: '0.05em', marginBottom: 12 }}>
          看看分析长什么样
        </p>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(28px, 4vw, 44px)', lineHeight: 1.2, letterSpacing: '-0.5px' }}>
          真实想法，真实分析
        </h2>
      </motion.div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24 }}>
        {EXAMPLES.map((ex, i) => (
          <motion.div
            key={ex.id}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, delay: i * 0.1 }}
            onClick={() => router.push(`/report/${ex.id}`)}
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: 28,
              cursor: 'pointer',
              transition: 'border-color 0.2s, box-shadow 0.2s',
              display: 'flex',
              flexDirection: 'column',
              gap: 20,
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent)';
              (e.currentTarget as HTMLElement).style.boxShadow = '0 0 0 1px var(--accent)';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)';
              (e.currentTarget as HTMLElement).style.boxShadow = 'none';
            }}
          >
            <p style={{
              fontFamily: 'var(--font-body)',
              fontSize: 15,
              lineHeight: 1.7,
              color: 'var(--text)',
              display: '-webkit-box',
              WebkitLineClamp: 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}>
              {ex.idea}
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {ex.tags.map((tag) => (
                <span
                  key={tag}
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11,
                    color: 'var(--accent)',
                    padding: '3px 10px',
                    border: '1px solid var(--border)',
                    borderRadius: 4,
                    letterSpacing: '0.02em',
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>

            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', marginTop: 'auto' }}>
              {ex.date}
            </span>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
