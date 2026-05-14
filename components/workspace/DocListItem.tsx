'use client';

import { motion } from 'framer-motion';
import { StatusRing } from './StatusRing';
import type { DocStatus } from '@/types/idealens';

interface DocListItemProps {
  num: string;
  title: string;
  subtitle: string;
  color: string;
  status: DocStatus;
  isActive: boolean;
  isClickable: boolean;
  isEdited?: boolean;
  index: number;
  onClick: () => void;
  onRetry?: () => void;
}

export function DocListItem({
  num, title, subtitle, color, status, isActive, isClickable, isEdited, index, onClick, onRetry,
}: DocListItemProps) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ type: 'spring', stiffness: 350, damping: 26, delay: index * 0.04 }}
      onClick={isClickable ? onClick : undefined}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '9px 20px',
        cursor: isClickable ? 'pointer' : 'default',
        background: isActive ? 'var(--accent-dim)' : 'transparent',
        borderLeft: isActive ? '2px solid var(--accent)' : '2px solid transparent',
        transition: 'background 0.18s ease, border-color 0.18s ease',
      }}
      whileHover={isClickable ? { backgroundColor: isActive ? undefined : 'var(--surface2)' } : undefined}
    >
      <StatusRing status={status} color={color} />

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: 9,
            color: isActive ? 'var(--accent)' : 'var(--muted)',
            letterSpacing: '0.08em', textTransform: 'uppercase', flexShrink: 0,
          }}>
            {num}
          </span>
          <span style={{
            fontSize: 13, fontWeight: 500,
            color: isActive ? 'var(--text)' : status === 'done' ? 'var(--text)' : 'var(--text2)',
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {title}
          </span>
        </div>
        <div style={{
          fontSize: 10.5, color: 'var(--muted)', marginTop: 1,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          display: 'flex', alignItems: 'center', gap: 6,
        }}>
          {status === 'generating' ? (
            <>
              <span style={{
                display: 'inline-block', width: 8, height: 8,
                border: '1.5px solid var(--border2)',
                borderTopColor: 'var(--accent)',
                borderRadius: '50%',
                animation: 'spin-ring 0.8s linear infinite',
              }} />
              生成中...
            </>
          ) : status === 'error' ? (
            <span style={{ color: 'var(--red)', display: 'flex', alignItems: 'center', gap: 6 }}>
              生成失败
              {onRetry && (
                <button
                  onClick={(e) => { e.stopPropagation(); onRetry(); }}
                  style={{
                    fontSize: 10, color: 'var(--accent)', background: 'none',
                    border: 'none', cursor: 'pointer', padding: 0,
                    fontFamily: 'var(--font-body)', textDecoration: 'underline',
                  }}
                >
                  重试
                </button>
              )}
            </span>
          ) : subtitle}
        </div>
      </div>

      {isEdited && (
        <span style={{
          fontFamily: 'var(--font-mono)', fontSize: 9,
          color: 'var(--accent)', letterSpacing: '0.05em',
        }}>
          已编辑
        </span>
      )}
      <div style={{
        width: 3, height: 24, borderRadius: 2,
        background: color,
        opacity: status === 'done' ? 0.9 : 0.15,
        flexShrink: 0,
        transition: 'opacity .3s',
      }} />
    </motion.div>
  );
}
