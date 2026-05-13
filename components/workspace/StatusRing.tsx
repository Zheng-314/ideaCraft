'use client';

import { motion } from 'framer-motion';
import type { DocStatus } from '@/types/idealens';

interface StatusRingProps {
  status: DocStatus;
  color: string;
}

export function StatusRing({ status, color }: StatusRingProps) {
  return (
    <div style={{ width: 28, height: 28, flexShrink: 0, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {status === 'pending' && (
        <svg viewBox="0 0 28 28" style={{ width: 28, height: 28 }}>
          <circle cx="14" cy="14" r="10" fill="none" stroke="var(--border2)" strokeWidth="1.5" />
        </svg>
      )}

      {status === 'generating' && (
        <motion.svg
          viewBox="0 0 28 28"
          style={{ width: 28, height: 28 }}
          animate={{ rotate: 360 }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
        >
          <circle cx="14" cy="14" r="10" fill="none" stroke="var(--border)" strokeWidth="1.5" />
          <path
            d="M14 4 A10 10 0 0 1 24 14"
            fill="none"
            stroke={color}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </motion.svg>
      )}

      {status === 'done' && (
        <motion.svg
          viewBox="0 0 28 28"
          style={{ width: 28, height: 28 }}
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 500, damping: 22 }}
        >
          <circle cx="14" cy="14" r="10" fill={color} fillOpacity={0.12} stroke={color} strokeWidth="1.5" />
          <motion.path
            d="M9.5 14l3.5 3.5 5.5-5.5"
            fill="none"
            stroke={color}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.35, delay: 0.05 }}
          />
        </motion.svg>
      )}

      {status === 'error' && (
        <svg viewBox="0 0 28 28" style={{ width: 28, height: 28 }}>
          <circle cx="14" cy="14" r="10" fill="rgba(192,57,43,0.1)" stroke="var(--red)" strokeWidth="1.5" />
          <path d="M10 10l8 8M18 10l-8 8" stroke="var(--red)" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
}
