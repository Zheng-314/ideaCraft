'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';

interface Idea {
  id: string;
  content: string;
  title: string | null;
  status: string;
  isPublic?: boolean;
  shareToken?: string | null;
  createdAt: string;
}

interface LibraryGridProps {
  ideas: Idea[];
  onDelete: (id: string) => void;
}

export function LibraryGrid({ ideas, onDelete }: LibraryGridProps) {
  const router = useRouter();

  if (ideas.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '120px 24px', color: 'var(--muted)', fontSize: 14 }}>
        <div style={{ fontSize: 40, color: 'var(--border2)', fontFamily: 'var(--font-display)', marginBottom: 16 }}>◎</div>
        <p style={{ marginBottom: 16, color: 'var(--text2)' }}>还没有分析过任何想法</p>
        <a href="/" style={{ color: 'var(--accent)', fontSize: 13, fontFamily: 'var(--font-mono)' }}>
          → 开始第一次分析
        </a>
      </div>
    );
  }

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
      gap: 16,
    }}>
      {ideas.map((idea, i) => (
        <IdeaCard
          key={idea.id}
          idea={idea}
          index={i}
          onClick={() => router.push(`/workspace/${idea.id}`)}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}

function IdeaCard({ idea, index, onClick, onDelete }: {
  idea: Idea;
  index: number;
  onClick: () => void;
  onDelete: (id: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isComplete = idea.status === 'complete';
  const isError = idea.status === 'error';

  function handleDeleteClick(e: React.MouseEvent) {
    e.stopPropagation();
    setConfirmDelete(true);
  }

  function handleConfirm(e: React.MouseEvent) {
    e.stopPropagation();
    onDelete(idea.id);
  }

  function handleCancel(e: React.MouseEvent) {
    e.stopPropagation();
    setConfirmDelete(false);
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 26, delay: index * 0.05 }}
        whileHover={{ y: -3, transition: { type: 'spring', stiffness: 400, damping: 22 } }}
        onClick={onClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          position: 'relative',
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 10,
          padding: '18px 20px',
          cursor: 'pointer',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          boxShadow: '0 1px 6px rgba(26,23,6,.04)',
        }}
      >
        {/* Delete button */}
        <AnimatePresence>
          {hovered && (
            <motion.button
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ duration: 0.12 }}
              onClick={handleDeleteClick}
              style={{
                position: 'absolute', top: 12, right: 12,
                width: 26, height: 26, borderRadius: 6,
                border: '1px solid var(--border2)',
                background: 'var(--bg)',
                color: 'var(--muted)',
                fontSize: 12, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'background .15s, color .15s',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--red-bg)'; (e.currentTarget as HTMLElement).style.color = 'var(--doc6)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'var(--bg)'; (e.currentTarget as HTMLElement).style.color = 'var(--muted)'; }}
            >
              ✕
            </motion.button>
          )}
        </AnimatePresence>

        {/* Date */}
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--muted)', paddingRight: 32 }}>
          {new Date(idea.createdAt).toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' })}
        </div>

        {/* Title / content */}
        <p style={{
          fontSize: 13.5, color: 'var(--text)', lineHeight: 1.65,
          margin: 0, flex: 1,
          display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden',
        }}>
          {idea.title || idea.content}
        </p>

        {/* Status badge */}
        <div>
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, letterSpacing: '.05em',
            padding: '3px 9px', borderRadius: 20,
            ...(isComplete
              ? { color: 'var(--green)', background: 'var(--green-bg)' }
              : isError
              ? { color: 'var(--doc6)', background: 'var(--red-bg)' }
              : { color: 'var(--accent)', background: 'rgba(168,114,42,.1)' }),
          }}>
            {isComplete ? '✓ 完成' : isError ? '✕ 错误' : '⋯ 生成中'}
          </span>
        </div>
      </motion.div>

      {/* Delete confirm modal */}
      <AnimatePresence>
        {confirmDelete && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,.45)', backdropFilter: 'blur(6px)' }}
            onClick={handleCancel}
          >
            <motion.div
              initial={{ scale: .93, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: .93, opacity: 0 }}
              transition={{ type: 'spring', damping: 28, stiffness: 360 }}
              onClick={e => e.stopPropagation()}
              style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, padding: '28px 32px', width: 320, textAlign: 'center' }}
            >
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--text)', marginBottom: 8 }}>删除这个想法？</div>
              <p style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.6, marginBottom: 22 }}>
                {(idea.title || idea.content).slice(0, 40)}...
              </p>
              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={handleCancel}
                  style={{ flex: 1, padding: '9px 0', borderRadius: 7, border: '1px solid var(--border2)', background: 'transparent', color: 'var(--text2)', fontSize: 13, cursor: 'pointer' }}>
                  取消
                </button>
                <button onClick={handleConfirm}
                  style={{ flex: 1, padding: '9px 0', borderRadius: 7, border: 'none', background: 'var(--red-strong)', color: 'var(--red-on-strong)', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                  确认删除
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
