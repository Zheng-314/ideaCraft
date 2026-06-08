'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Option {
  label: string;
  text: string;
  data?: Record<string, unknown>;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  options?: Option[];
  phase?: number;
  phaseComplete?: boolean;
}

interface BrainstormChatProps {
  initialIdea: string;
  onComplete: (refinedIdea: string) => void;
  onCancel: () => void;
}

const PHASE_NAMES = [
  '收集产品信息',
  '理想信念与产品哲学',
  '产品定位与市场分析',
  '用户需求分析',
  'UI/UX 设计原则',
  '商业化策略',
  '落地执行',
];

// 清理 markdown 格式，让文字更干净
function formatMessage(text: string): string {
  if (!text) return '';

  // 移除 markdown 格式
  let cleaned = text
    // 移除 **粗体** → 粗体
    .replace(/\*\*(.*?)\*\*/g, '$1')
    // 移除 *斜体* → 斜体
    .replace(/\*(.*?)\*/g, '$1')
    // 移除 __粗体__ → 粗体
    .replace(/__(.*?)__/g, '$1')
    // 移除 _斜体_ → 斜体
    .replace(/_(.*?)_/g, '$1')
    // 移除 ~~删除线~~ → 删除线
    .replace(/~~(.*?)~~/g, '$1')
    // 移除 `代码` → 代码
    .replace(/`(.*?)`/g, '$1')
    // 移除 [链接](url) → 链接
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // 移除 # 标题
    .replace(/^#{1,6}\s+/gm, '')
    // 移除 - 无序列表
    .replace(/^\s*[-*+]\s+/gm, '• ')
    // 移除 1. 有序列表
    .replace(/^\s*\d+\.\s+/gm, '')
    // 移除 > 引用
    .replace(/^>\s+/gm, '')
    // 移除多余空行
    .replace(/\n{3,}/g, '\n\n')
    // 移除首尾空白
    .trim();

  return cleaned;
}

export function BrainstormChat({ initialIdea, onComplete, onCancel }: BrainstormChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [refinedIdea, setRefinedIdea] = useState(initialIdea);
  const [input, setInput] = useState('');
  const [currentPhase, setCurrentPhase] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Start conversation on mount
  useEffect(() => {
    sendMessage(initialIdea, []);
  }, []);

  async function sendMessage(content: string, history: Message[]) {
    setLoading(true);
    try {
      const res = await fetch('/api/brainstorm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idea: refinedIdea, messages: [...history, { role: 'user', content }] }),
      });
      const data = await res.json();

      if (data.error) {
        setMessages(prev => [...prev, { role: 'assistant', content: `出错了：${data.error}`, options: [] }]);
        return;
      }

      const aiMsg: Message = {
        role: 'assistant',
        content: data.message,
        options: data.options,
        phase: data.phase,
        phaseComplete: data.phaseComplete,
      };
      setMessages(prev => [...prev, aiMsg]);

      // Update phase
      if (data.phase !== undefined && data.phase >= 0) {
        setCurrentPhase(data.phase);
      }

      // Check if complete (only when phase is -1, meaning summary stage)
      if (data.phaseComplete && data.phase === -1) {
        setIsComplete(true);
      }
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: '网络错误，请重试', options: [] }]);
    } finally {
      setLoading(false);
    }
  }

  function handleOptionClick(option: Option) {
    const userMsg: Message = { role: 'user', content: `${option.label}. ${option.text}` };
    setMessages(prev => [...prev, userMsg]);

    // Exit options when complete
    if (isComplete) {
      if (option.label === 'A') {
        // Start analysis
        onComplete(refinedIdea);
        return;
      }
      if (option.label === 'B') {
        // Unlock input for custom details
        setIsComplete(false);
        setMessages(prev => [...prev, { role: 'assistant', content: '好的，请在下方输入你想补充的内容：', options: [] }]);
        setTimeout(() => inputRef.current?.focus(), 100);
        return;
      }
      if (option.label === 'C') {
        // Restart
        setMessages([]);
        setRefinedIdea(initialIdea);
        setIsComplete(false);
        setCurrentPhase(0);
        sendMessage(initialIdea, []);
        return;
      }
    }

    // Update refined idea with data from option
    if (option.data) {
      setRefinedIdea(prev => {
        const updated = prev + '\n' + JSON.stringify(option.data);
        return updated.trim();
      });
    }

    // Send to AI
    sendMessage(`${option.label}. ${option.text}`, [...messages, userMsg]);
  }

  function handleCustomInput() {
    if (!input.trim() || loading) return;
    const userMsg: Message = { role: 'user', content: input.trim() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    sendMessage(input.trim(), [...messages, userMsg]);
  }

  const lastAssistantMsg = [...messages].reverse().find(m => m.role === 'assistant');
  const lastOptions = lastAssistantMsg?.options;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 14,
        overflow: 'hidden',
        display: 'flex', flexDirection: 'column',
        maxHeight: 520,
      }}
    >
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '12px 18px',
        borderBottom: '1px solid var(--border)',
        background: 'var(--surface2)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)', animation: 'pulse-dot 2s infinite' }} />
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text2)', letterSpacing: '.06em' }}>
            产品决策金字塔 · Phase {currentPhase}/6
          </span>
        </div>
        <button onClick={onCancel} style={{
          background: 'none', border: 'none', cursor: 'pointer',
          color: 'var(--muted)', fontSize: 12, fontFamily: 'var(--font-mono)',
        }}>
          关闭
        </button>
      </div>

      {/* Progress bar */}
      <div style={{
        height: 3,
        background: 'var(--border)',
        position: 'relative',
      }}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${(currentPhase / 6) * 100}%` }}
          transition={{ duration: 0.3 }}
          style={{
            height: '100%',
            background: 'var(--accent)',
            borderRadius: '0 2px 2px 0',
          }}
        />
      </div>

      {/* Phase indicator */}
      {currentPhase >= 0 && currentPhase < PHASE_NAMES.length && (
        <div style={{
          padding: '6px 18px',
          background: 'var(--accent-dim)',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', gap: 6,
        }}>
          <span style={{ fontSize: 10, color: 'var(--accent)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
            PHASE {currentPhase}
          </span>
          <span style={{ fontSize: 11, color: 'var(--text2)' }}>
            {PHASE_NAMES[currentPhase]}
          </span>
          {currentPhase > 0 && (
            <span style={{ fontSize: 10, color: 'var(--muted)', marginLeft: 'auto' }}>
              ✓ 已完成 {currentPhase} 层
            </span>
          )}
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {messages.length === 0 && !loading && (
          <p style={{ fontSize: 13, color: 'var(--muted)', textAlign: 'center', padding: '20px 0' }}>
            AI 正在分析你的产品想法...
          </p>
        )}

        {messages.map((msg, i) => (
          <div key={i} style={{
            alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
            maxWidth: '85%',
          }}>
            <div style={{
              padding: '10px 14px',
              borderRadius: msg.role === 'user' ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
              background: msg.role === 'user' ? 'var(--accent)' : 'var(--bg)',
              color: msg.role === 'user' ? '#fff' : 'var(--text)',
              fontSize: 13, lineHeight: 1.65,
              border: msg.role === 'user' ? 'none' : '1px solid var(--border)',
            }}>
              {formatMessage(msg.content)}
            </div>

            {/* Options as buttons */}
            {msg.role === 'assistant' && msg.options && msg.options.length > 0 && i === messages.length - 1 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                {msg.options!.map((opt) => (
                  <button
                    key={opt.label}
                    onClick={() => handleOptionClick(opt)}
                    disabled={loading}
                    style={{
                      display: 'flex', alignItems: 'flex-start', gap: 8,
                      padding: '8px 12px', borderRadius: 8,
                      background: 'var(--surface)', border: '1px solid var(--border)',
                      cursor: loading ? 'default' : 'pointer',
                      textAlign: 'left', fontSize: 12.5, color: 'var(--text)',
                      fontFamily: 'var(--font-body)', lineHeight: 1.5,
                      transition: 'border-color .15s, background .15s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.background = 'var(--accent-dim)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--surface)'; }}
                  >
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent)', fontWeight: 700, flexShrink: 0, marginTop: 1 }}>{opt.label}</span>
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

      {/* Refined idea preview */}
      {messages.length > 2 && (
        <div style={{
          padding: '8px 18px', borderTop: '1px solid var(--border)',
          background: 'var(--surface2)',
        }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--muted)', letterSpacing: '.08em', marginBottom: 3 }}>当前想法</div>
          <p style={{
            fontSize: 11, color: 'var(--text2)', lineHeight: 1.5, margin: 0,
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {refinedIdea.trim().slice(0, 120)}{refinedIdea.trim().length > 120 ? '…' : ''}
          </p>
        </div>
      )}

      {/* Input area */}
      <div style={{
        display: 'flex', gap: 8, padding: '10px 14px',
        borderTop: '1px solid var(--border)', background: 'var(--surface)',
      }}>
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') handleCustomInput(); }}
          placeholder={isComplete ? '请选择上方的选项' : '或者自己补充...'}
          disabled={loading}
          style={{
            flex: 1, padding: '6px 10px', borderRadius: 6,
            border: '1px solid var(--border)', background: 'var(--bg)',
            fontSize: 12.5, color: 'var(--text)', outline: 'none',
            fontFamily: 'var(--font-body)',
          }}
        />
        <button onClick={handleCustomInput} disabled={!input.trim() || loading} style={{
          padding: '6px 12px', borderRadius: 6,
          background: input.trim() ? 'var(--accent)' : 'var(--border)',
          color: input.trim() ? '#000' : 'var(--muted)',
          fontSize: 12, fontWeight: 500, border: 'none',
          cursor: input.trim() ? 'pointer' : 'default',
          fontFamily: 'var(--font-body)',
        }}>
          发送
        </button>
      </div>
    </motion.div>
  );
}
