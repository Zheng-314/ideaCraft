'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface BetaToolsProps {
  ideaText: string;
  compact?: boolean;
}

interface BetaAccess {
  canUsePpt: boolean;
  canUseImage: boolean;
  canUsePrompt: boolean;
  reason: 'dev-open' | 'pro' | 'locked';
}

interface PptResult {
  title: string;
  mode: 'pitch' | 'explain';
  audience: string;
  positioning: string;
  slides: Array<{ title: string; bullets: string[] }>;
  html: string;
}

interface ImageResult {
  brandName: string;
  tagline: string;
  colorPalette: string;
  logoPrompt: string;
  posterPrompt: string;
  posterHtml: string;
}

interface PromptResult {
  projectName: string;
  techStack: string;
  systemPrompt: string;
  userPrompt: string;
  constraints: string[];
  deliverables: string[];
}

type ToolId = 'image' | 'ppt' | 'prompt';

const TOOLS: Array<{ id: ToolId; icon: string; title: string; subtitle: string; badge: string }> = [
  { id: 'image', icon: '◈', title: '品牌海报', subtitle: 'Logo + 宣传海报提示词', badge: 'IMAGE 2.0' },
  { id: 'ppt', icon: '◧', title: '演示文稿', subtitle: '融资路演 / 产品讲解', badge: 'PPT' },
  { id: 'prompt', icon: '◉', title: 'AI 开发提示词', subtitle: '工程化 Claude 提示词包', badge: 'PROMPT' },
];

export function BetaTools({ ideaText, compact }: BetaToolsProps) {
  const router = useRouter();
  const [access, setAccess] = useState<BetaAccess | null>(null);
  const [activeTab, setActiveTab] = useState<ToolId>('image');
  const [pptMode, setPptMode] = useState<'pitch' | 'explain'>('pitch');
  const [loading, setLoading] = useState<ToolId | null>(null);
  const [error, setError] = useState('');
  const [ppt, setPpt] = useState<PptResult | null>(null);
  const [image, setImage] = useState<ImageResult | null>(null);
  const [prompt, setPrompt] = useState<PromptResult | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/entitlements')
      .then((r) => r.json())
      .then((d) => setAccess(d.betaTools))
      .catch(() => setAccess({ canUsePpt: false, canUseImage: false, canUsePrompt: false, reason: 'locked' }));
  }, []);

  function canUse(tool: ToolId) {
    if (!access) return false;
    if (tool === 'image') return access.canUseImage;
    if (tool === 'ppt') return access.canUsePpt;
    return access.canUsePrompt;
  }

  async function generate(tool: ToolId) {
    if (!canUse(tool)) { router.push('/pricing'); return; }
    try {
      setLoading(tool);
      setError('');
      const body: Record<string, string> = { idea: ideaText };
      if (tool === 'ppt') body.mode = pptMode;
      const res = await fetch(`/api/beta/${tool}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.status === 401) { router.push('/login'); return; }
      if (res.status === 403) { router.push('/pricing'); return; }
      if (!res.ok) throw new Error('生成失败，请稍后重试');
      const data = await res.json();
      if (tool === 'ppt') setPpt(data);
      else if (tool === 'image') setImage(data);
      else setPrompt(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : '生成失败');
    } finally {
      setLoading(null);
    }
  }

  async function copyText(text: string, key: string) {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }

  const isLocked = access?.reason === 'locked';

  // Compact sidebar entry — just links to each tool
  if (compact) {
    return (
      <div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--accent)', letterSpacing: '.12em', textTransform: 'uppercase', marginBottom: 8 }}>
          ✦ Pro 增值服务
        </div>
        {TOOLS.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              if (!canUse(t.id)) { router.push('/pricing'); return; }
              setActiveTab(t.id);
            }}
            style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: 8,
              padding: '6px 8px', borderRadius: 5, border: 'none',
              background: 'none', cursor: 'pointer', textAlign: 'left',
              marginBottom: 2,
            }}
          >
            <span style={{ fontSize: 11, color: 'var(--muted)', flexShrink: 0 }}>{t.icon}</span>
            <span style={{ fontSize: 12, color: 'var(--text2)', flex: 1 }}>{t.title}</span>
            {isLocked && (
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--accent)', letterSpacing: '.06em' }}>PRO</span>
            )}
          </button>
        ))}
      </div>
    );
  }

  return (
    <section style={{ marginBottom: 32, borderRadius: 14, border: '1px solid var(--border)', overflow: 'hidden', background: 'var(--surface)' }}>
      {/* Header */}
      <div style={{ padding: '16px 20px 0', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--muted)', letterSpacing: '0.1em' }}>增值服务</span>
          {isLocked && (
            <span style={{ padding: '2px 7px', borderRadius: 999, fontSize: 10, fontFamily: 'var(--font-mono)', background: 'rgba(168,114,42,0.12)', color: 'var(--accent)' }}>PRO</span>
          )}
        </div>
        {/* Tab bar */}
        <div style={{ display: 'flex', gap: 0 }}>
          {TOOLS.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 7,
                padding: '10px 16px',
                background: 'none', border: 'none', cursor: 'pointer',
                borderBottom: activeTab === t.id ? '2px solid var(--accent)' : '2px solid transparent',
                color: activeTab === t.id ? 'var(--text)' : 'var(--muted)',
                fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: activeTab === t.id ? 600 : 400,
                transition: 'all 0.15s',
              }}
            >
              <span style={{ fontSize: 15 }}>{t.icon}</span>
              {t.title}
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, padding: '1px 5px', borderRadius: 4, background: 'var(--border)', color: 'var(--muted)' }}>{t.badge}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Panel body */}
      <div style={{ padding: 20 }}>
        {error && <p style={{ color: 'var(--red, #e05252)', fontSize: 13, marginBottom: 12 }}>{error}</p>}

        {/* IMAGE PANEL */}
        {activeTab === 'image' && (
          <div>
            {loading === 'image' ? (
              <GeneratingOverlay label="品牌素材" />
            ) : (
              <>
                <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 16, lineHeight: 1.6 }}>
                  基于你的产品想法，AI 将生成品牌名、口号、配色方案，以及可直接用于 Midjourney / DALL·E 的 Logo 和宣传海报提示词。
                </p>
                <button onClick={() => generate('image')} disabled={loading !== null || access === null} style={btnStyle(false)}>
                  {isLocked ? '升级 Pro 解锁' : '生成品牌素材'}
                </button>
                {image && <ImageResultView data={image} copied={copied} onCopy={copyText} />}
              </>
            )}
          </div>
        )}

        {/* PPT PANEL */}
        {activeTab === 'ppt' && (
          <div>
            {loading === 'ppt' ? (
              <GeneratingOverlay label={pptMode === 'pitch' ? '融资路演 PPT' : '产品讲解 PPT'} />
            ) : (
              <>
                <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 16, lineHeight: 1.6 }}>
                  选择演示类型，AI 将生成完整的 HTML 演示文稿，支持键盘翻页。
                </p>
                <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                  {(['pitch', 'explain'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => { setPptMode(m); setPpt(null); }}
                      style={{
                        padding: '7px 14px', borderRadius: 7, fontSize: 13, cursor: 'pointer',
                        border: pptMode === m ? '1.5px solid var(--accent)' : '1px solid var(--border2)',
                        background: pptMode === m ? 'rgba(245,166,35,0.08)' : 'none',
                        color: pptMode === m ? 'var(--accent)' : 'var(--text2)',
                        fontFamily: 'var(--font-body)', fontWeight: pptMode === m ? 600 : 400,
                        transition: 'all 0.15s',
                      }}
                    >
                      {m === 'pitch' ? '融资路演' : '产品讲解'}
                    </button>
                  ))}
                </div>
                <button onClick={() => generate('ppt')} disabled={loading !== null || access === null} style={btnStyle(false)}>
                  {isLocked ? '升级 Pro 解锁' : `生成${pptMode === 'pitch' ? '融资路演' : '产品讲解'} 演示`}
                </button>
                {ppt && <PptResultView data={ppt} />}
              </>
            )}
          </div>
        )}

        {/* PROMPT PANEL */}
        {activeTab === 'prompt' && (
          <div>
            {loading === 'prompt' ? (
              <GeneratingOverlay label="开发提示词包" />
            ) : (
              <>
                <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 16, lineHeight: 1.6 }}>
                  生成一份工程化的 AI 开发提示词包，包含系统提示词、用户提示词、技术约束和交付物清单，可直接交给 Claude 或其他 AI 开始开发。
                </p>
                <button onClick={() => generate('prompt')} disabled={loading !== null || access === null} style={btnStyle(false)}>
                  {isLocked ? '升级 Pro 解锁' : '生成开发提示词包'}
                </button>
                {prompt && <PromptResultView data={prompt} copied={copied} onCopy={copyText} />}
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function btnStyle(secondary: boolean): React.CSSProperties {
  return {
    padding: '9px 18px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer',
    border: secondary ? '1px solid var(--border2)' : 'none',
    background: secondary ? 'none' : 'var(--accent)',
    color: secondary ? 'var(--text2)' : '#000',
    fontFamily: 'var(--font-body)', transition: 'opacity 0.15s',
    marginBottom: 20,
  };
}

function CopyButton({ text, id, copied, onCopy }: { text: string; id: string; copied: string | null; onCopy: (t: string, k: string) => void }) {
  return (
    <button
      onClick={() => onCopy(text, id)}
      style={{ padding: '4px 10px', borderRadius: 5, fontSize: 11, cursor: 'pointer', border: '1px solid var(--border2)', background: 'none', color: 'var(--muted)', fontFamily: 'var(--font-mono)', transition: 'all 0.15s' }}
    >
      {copied === id ? '✓ 已复制' : '复制'}
    </button>
  );
}

function ImageResultView({ data, copied, onCopy }: { data: ImageResult; copied: string | null; onCopy: (t: string, k: string) => void }) {
  function openPoster() {
    const blob = new Blob([data.posterHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  }

  return (
    <div style={{ marginTop: 20, display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
        <button onClick={openPoster} style={{
          padding: '8px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer',
          border: 'none', background: 'var(--accent)', color: '#000', fontFamily: 'var(--font-body)',
        }}>
          打开海报 →
        </button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <InfoBlock label="品牌名" value={data.brandName} />
        <InfoBlock label="口号" value={data.tagline} />
      </div>
      <InfoBlock label="配色方案" value={data.colorPalette} />
      <PromptBlock label="LOGO PROMPT" value={data.logoPrompt} id="logo" copied={copied} onCopy={onCopy} />
      <PromptBlock label="POSTER PROMPT" value={data.posterPrompt} id="poster" copied={copied} onCopy={onCopy} />
    </div>
  );
}

function PptResultView({ data }: { data: PptResult }) {
  function openPresentation() {
    const blob = new Blob([data.html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  }

  return (
    <div style={{ marginTop: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <span style={{ fontSize: 16, fontWeight: 700 }}>{data.title}</span>
        <span style={{ padding: '2px 8px', borderRadius: 999, fontSize: 11, fontFamily: 'var(--font-mono)', background: data.mode === 'pitch' ? 'rgba(245,166,35,0.12)' : 'rgba(80,140,220,0.12)', color: data.mode === 'pitch' ? 'var(--accent)' : '#5a9fd4' }}>
          {data.mode === 'pitch' ? '融资路演' : '产品讲解'}
        </span>
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button onClick={openPresentation} style={{
          padding: '8px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer',
          border: 'none', background: 'var(--accent)', color: '#000', fontFamily: 'var(--font-body)',
        }}>
          打开演示 →
        </button>
        <CopyButton text={data.html} id="ppt-html" copied={null} onCopy={() => {}} />
      </div>
      <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 4 }}>受众：{data.audience}</p>
      <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 16 }}>定位：{data.positioning}</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {data.slides.map((slide, i) => (
          <div key={i} style={{ padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)' }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6, color: 'var(--text)' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', marginRight: 8 }}>{String(i + 1).padStart(2, '0')}</span>
              {slide.title}
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 3 }}>
              {slide.bullets.map((b, j) => (
                <li key={j} style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.5 }}>{b}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function PromptResultView({ data, copied, onCopy }: { data: PromptResult; copied: string | null; onCopy: (t: string, k: string) => void }) {
  const fullPrompt = `# ${data.projectName}\n\n## Tech Stack\n${data.techStack}\n\n## System Prompt\n${data.systemPrompt}\n\n## User Prompt\n${data.userPrompt}\n\n## Constraints\n${data.constraints.map((c) => `- ${c}`).join('\n')}\n\n## Deliverables\n${data.deliverables.map((d) => `- ${d}`).join('\n')}`;

  return (
    <div style={{ marginTop: 20, display: 'grid', gap: 12 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <InfoBlock label="项目名" value={data.projectName} />
        <InfoBlock label="技术栈" value={data.techStack} />
      </div>
      <PromptBlock label="SYSTEM PROMPT" value={data.systemPrompt} id="sys" copied={copied} onCopy={onCopy} />
      <PromptBlock label="USER PROMPT" value={data.userPrompt} id="usr" copied={copied} onCopy={onCopy} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <ListBlock label="技术约束" items={data.constraints} />
        <ListBlock label="交付物" items={data.deliverables} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <CopyButton text={fullPrompt} id="full" copied={copied} onCopy={onCopy} />
      </div>
    </div>
  );
}

function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)' }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--muted)', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 13, color: 'var(--text)', fontWeight: 500 }}>{value}</div>
    </div>
  );
}

function PromptBlock({ label, value, id, copied, onCopy }: { label: string; value: string; id: string; copied: string | null; onCopy: (t: string, k: string) => void }) {
  return (
    <div style={{ padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--muted)' }}>{label}</span>
        <CopyButton text={value} id={id} copied={copied} onCopy={onCopy} />
      </div>
      <p style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.65, whiteSpace: 'pre-wrap', margin: 0 }}>{value}</p>
    </div>
  );
}

function ListBlock({ label, items }: { label: string; items: string[] }) {
  return (
    <div style={{ padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)' }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--muted)', marginBottom: 8 }}>{label}</div>
      <ul style={{ margin: 0, paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {items.map((item, i) => (
          <li key={i} style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.5 }}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function GeneratingOverlay({ label }: { label: string }) {
  const tips = [
    '正在构思演示结构...',
    'AI 在组织核心要点...',
    '设计演示风格...',
    '生成幻灯片页面...',
    '即将完成...',
  ];
  const [tipIdx, setTipIdx] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setTipIdx(i => (i + 1) % tips.length);
        setVisible(true);
      }, 300);
    }, 2200);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', padding: '48px 20px', gap: 20,
    }}>
      {/* Spinner */}
      <div style={{ position: 'relative', width: 56, height: 56 }}>
        <div style={{
          position: 'absolute', inset: 0,
          border: '2px solid var(--border)', borderTopColor: 'var(--accent)',
          borderRadius: '50%', animation: 'spin-ring 1s linear infinite',
        }} />
        <div style={{
          position: 'absolute', inset: 6,
          border: '2px solid transparent', borderBottomColor: 'var(--accent)',
          borderRadius: '50%', animation: 'spin-ring 1.4s linear infinite reverse',
        }} />
        <div style={{
          position: 'absolute', top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)',
          animation: 'pulse-dot 1.5s ease-in-out infinite',
        }} />
      </div>

      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
          正在生成{label}
        </div>
        <div style={{
          fontSize: 12, color: 'var(--muted)',
          opacity: visible ? 1 : 0, transition: 'opacity .3s ease',
          minHeight: 18,
        }}>
          {tips[tipIdx]}
        </div>
      </div>

      {/* Animated dots */}
      <div style={{ display: 'flex', gap: 6 }}>
        {[0, 1, 2, 3, 4].map(i => (
          <div key={i} style={{
            width: 4, height: 4, borderRadius: '50%',
            background: 'var(--accent)',
            animation: `pulse-dot 1.2s ease-in-out ${i * 0.15}s infinite`,
          }} />
        ))}
      </div>
    </div>
  );
}
