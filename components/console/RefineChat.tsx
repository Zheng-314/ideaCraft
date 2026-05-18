'use client';

import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { DOC_SCHEMA } from '@/lib/schemas/docs';
import type { PendingChange } from '@/lib/utils/diff-highlight';
import { useTrack } from '@/lib/analytics/useTrack';

interface RefineOption {
  label: string;
  text: string;
  original: string;
  replacement: string;
}

interface RefineMessage {
  role: 'user' | 'assistant';
  content: string;
  options?: RefineOption[];
}

interface RefineChatProps {
  reportContent: string;
  reportTitle: string;
  ideaText: string;
  activeDocId: string | null;
  contentDocId: string;  // the actual doc whose content is in reportContent
  pendingChange: PendingChange | null;
  confirmResult: 'confirmed' | 'cancelled' | null;
  onPreview: (change: PendingChange) => void;
  onConfirmResultConsumed: () => void;
  onDocChange: (docId: string) => void;
  onClose: () => void;
}

const WELCOME: RefineMessage = {
  role: 'assistant',
  content: '你好！我是你的报告顾问。\n\n随便聊就行——问我报告相关的问题，告诉我哪里想改，或者让我帮你看看哪里可以优化。\n\n直接说你想聊什么？',
};

export function RefineChat({
  reportContent, reportTitle, ideaText,
  activeDocId, contentDocId, pendingChange, confirmResult,
  onPreview, onConfirmResultConsumed, onDocChange, onClose,
}: RefineChatProps) {
  const [messages, setMessages] = useState<RefineMessage[]>([WELCOME]);
  const [loading, setLoading] = useState(false);
  const track = useTrack();
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const analysisDocs = DOC_SCHEMA.filter(d => d.id !== 'overview');

  // Auto-scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  // React to confirm/cancel from parent
  useEffect(() => {
    if (!confirmResult) return;

    if (confirmResult === 'confirmed') {
      track('refine_confirm');
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '已修改！还有其他想改的地方吗？直接告诉我就行。',
      }]);
    } else {
      track('refine_cancel');
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '已取消。想改别的地方？还是告诉我你的想法。',
      }]);
    }

    onConfirmResultConsumed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirmResult]);

  async function callRefineAPI(history: RefineMessage[]) {
    setLoading(true);
    try {
      const apiMessages = history.map(m => ({ role: m.role, content: m.content }));

      const res = await fetch('/api/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportContent,
          reportTitle,
          ideaText,
          messages: apiMessages,
        }),
      });
      const data = await res.json();

      if (data.error) {
        setMessages(prev => [...prev, { role: 'assistant', content: `出错了：${data.error}` }]);
        return;
      }

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.message || '',
        options: data.options || [],
      }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: '网络错误，请重试' }]);
    } finally {
      setLoading(false);
    }
  }

  function handleOptionClick(option: RefineOption) {
    const userMsg: RefineMessage = { role: 'user', content: `${option.label}. ${option.text}` };
    track('refine_option_click', { label: option.label });

    if (option.original && option.replacement) {
      if (reportContent.includes(option.original)) {
        setMessages(prev => [...prev, userMsg, {
          role: 'assistant',
          content: '看一下中间的修改预览，满意就点「确认应用」。',
        }]);
        onPreview({
          docId: contentDocId,
          original: option.original,
          replacement: option.replacement,
          label: option.text,
        });
      } else {
        setMessages(prev => [...prev, userMsg, {
          role: 'assistant',
          content: '这段内容可能已经被改过了，告诉我你想改哪里，我重新分析。',
        }]);
      }
    } else {
      setMessages(prev => [...prev, userMsg]);
      callRefineAPI([...messages, userMsg]);
    }
  }

  function handleSend() {
    if (!input.trim() || loading) return;
    const userMsg: RefineMessage = { role: 'user', content: input.trim() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    callRefineAPI([...messages, userMsg]);
  }

  return (
    <div style={{
      height: '100%',
      display: 'flex', flexDirection: 'column',
      background: 'var(--surface)',
    }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '12px 16px',
        borderBottom: '1px solid var(--border)',
        background: 'var(--surface2)',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)' }} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text2)', letterSpacing: '.06em' }}>
              报告打磨
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, color: 'var(--muted)' }}>正在打磨：</span>
            <select
              value={activeDocId || ''}
              onChange={e => { if (e.target.value) { setMessages([WELCOME]); onDocChange(e.target.value); } }}
              disabled={!!pendingChange || loading}
              style={{
                fontSize: 11, color: 'var(--text)', background: 'var(--bg)',
                border: '1px solid var(--border)', borderRadius: 5,
                padding: '2px 6px', cursor: pendingChange ? 'not-allowed' : 'pointer',
                fontFamily: 'var(--font-body)', outline: 'none',
              }}
            >
              {analysisDocs.map(d => (
                <option key={d.id} value={d.id}>{d.title}</option>
              ))}
            </select>
          </div>
        </div>
        <button onClick={onClose} style={{
          background: 'none', border: '1px solid var(--border)', cursor: 'pointer',
          color: 'var(--muted)', fontSize: 11, padding: '3px 10px', borderRadius: 6,
          fontFamily: 'var(--font-mono)', transition: 'all .15s',
        }}
          onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg)'; e.currentTarget.style.color = 'var(--text)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--muted)'; }}
        >
          关闭
        </button>
      </div>

      {/* Pending change indicator */}
      {pendingChange && (
        <div style={{
          padding: '8px 16px',
          background: 'rgba(168,114,42,.06)',
          borderBottom: '1px solid rgba(168,114,42,.15)',
          display: 'flex', alignItems: 'center', gap: 8,
          flexShrink: 0,
        }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)', animation: 'pulse-dot 1.2s infinite' }} />
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent)', letterSpacing: '.04em' }}>
            等待确认：{pendingChange.label}
          </span>
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {messages.map((msg, i) => (
          <div key={i} style={{
            alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
            maxWidth: '90%',
          }}>
            <div style={{
              padding: '10px 14px',
              borderRadius: msg.role === 'user' ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
              background: msg.role === 'user' ? 'var(--accent)' : 'var(--bg)',
              color: msg.role === 'user' ? '#fff' : 'var(--text)',
              fontSize: 13, lineHeight: 1.65,
              border: msg.role === 'user' ? 'none' : '1px solid var(--border)',
              whiteSpace: 'pre-line',
            }}>
              {msg.content}
            </div>

            {/* Option buttons — last assistant msg, no pending change */}
            {msg.role === 'assistant' && msg.options && msg.options.length > 0 && i === messages.length - 1 && !pendingChange && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                {msg.options.map((opt) => (
                  <button
                    key={opt.label}
                    onClick={() => handleOptionClick(opt)}
                    disabled={loading}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 8,
                      padding: '9px 14px', borderRadius: 10,
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      cursor: loading ? 'default' : 'pointer',
                      textAlign: 'left', fontSize: 13, color: 'var(--text)',
                      fontFamily: 'var(--font-body)', lineHeight: 1.5,
                      transition: 'all .15s',
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.borderColor = 'var(--accent)';
                      e.currentTarget.style.background = 'var(--accent-dim)';
                      e.currentTarget.style.transform = 'translateX(2px)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.borderColor = 'var(--border)';
                      e.currentTarget.style.background = 'var(--surface)';
                      e.currentTarget.style.transform = 'none';
                    }}
                  >
                    <span style={{
                      fontFamily: 'var(--font-mono)', fontSize: 10,
                      color: 'var(--accent)', fontWeight: 700,
                      flexShrink: 0, width: 16,
                    }}>
                      {opt.label}
                    </span>
                    <span>{opt.text}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div style={{ display: 'flex', gap: 4, padding: '8px 0' }}>
            {[0, 1, 2].map(i => (
              <div key={i} style={{
                width: 6, height: 6, borderRadius: '50%',
                background: 'var(--accent)', opacity: 0.4,
                animation: `pulse-dot 1.2s ease-in-out ${i * 0.15}s infinite`,
              }} />
            ))}
          </div>
        )}
      </div>

      {/* Input */}
      <div style={{
        display: 'flex', gap: 8, padding: '10px 14px',
        borderTop: '1px solid var(--border)', background: 'var(--surface)',
        flexShrink: 0,
      }}>
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') handleSend(); }}
          placeholder={pendingChange ? '请先确认或取消中间的修改...' : '告诉我你想改哪里...'}
          disabled={loading || !!pendingChange}
          style={{
            flex: 1, padding: '8px 12px', borderRadius: 8,
            border: '1px solid var(--border)', background: 'var(--bg)',
            fontSize: 13, color: 'var(--text)', outline: 'none',
            fontFamily: 'var(--font-body)',
            opacity: pendingChange ? 0.5 : 1,
          }}
        />
        <button onClick={handleSend} disabled={!input.trim() || loading || !!pendingChange} style={{
          padding: '8px 14px', borderRadius: 8,
          background: input.trim() && !pendingChange ? 'var(--accent)' : 'var(--border)',
          color: input.trim() && !pendingChange ? '#000' : 'var(--muted)',
          fontSize: 13, fontWeight: 500, border: 'none',
          cursor: input.trim() && !pendingChange ? 'pointer' : 'default',
          fontFamily: 'var(--font-body)',
        }}>
          发送
        </button>
      </div>
    </div>
  );
}
