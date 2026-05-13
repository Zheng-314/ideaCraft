'use client';

import { motion } from 'framer-motion';

interface ProgressBarProps {
  percent: number;
}

export function ProgressBar({ percent }: ProgressBarProps) {
  return (
    <div style={{ height: 2, background: 'var(--border)', borderRadius: 1, marginTop: 14, overflow: 'hidden' }}>
      <motion.div
        style={{ height: '100%', background: 'var(--accent)', borderRadius: 1, transformOrigin: 'left' }}
        initial={{ width: '0%' }}
        animate={{ width: `${percent}%` }}
        transition={{ type: 'spring', stiffness: 80, damping: 20 }}
      />
    </div>
  );
}
