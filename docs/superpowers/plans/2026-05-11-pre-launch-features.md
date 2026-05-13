# IdeaLens 上线前功能优化 — 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在上线推广前完成 6 项功能优化：免注册体验、示例案例、详细进度、导出复制、可编辑报告、Beta 工具正式化

**Architecture:** 基于现有 Next.js App Router + Zustand + 内存存储架构，新增匿名分析 API，扩展工作区 UI 组件

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS v4, Zustand, DeepSeek API, `turndown` (Markdown 导出)

---

## 文件变更总览

### 新建文件
- `app/api/analyze/anonymous/route.ts` — 匿名分析流式 API
- `components/workspace/ExportToolbar.tsx` — 导出工具栏组件
- `components/workspace/EditableDocReader.tsx` — 可编辑报告阅读器
- `components/landing/LandingExamples.tsx` — 落地页案例展示组件
- `components/workspace/AnonymousGate.tsx` — 匿名内容截断 + 注册引导

### 修改文件
- `proxy.ts` — 放开 `/workspace` 匿名访问
- `app/page.tsx` — 匿名分析流程 + 案例展示区域
- `app/(app)/workspace/[id]/page.tsx` — 匿名 workspace 加载
- `store/workspace.ts` — 新增 `editedDocs` 字段
- `components/workspace/useDocStream.ts` — 匿名流式支持
- `components/workspace/DocList.tsx` — 进度增强、编辑状态
- `components/workspace/DocListItem.tsx` — 状态指示器 UI
- `components/workspace/WorkspaceLayout.tsx` — 导出工具栏集成、进度文本
- `components/workspace/ContentViewer.tsx` — 集成编辑器 + 导出栏
- `components/workspace/DocReader.tsx` — 删除，被 EditableDocReader 替代
- `components/workspace/BetaTools.tsx` — 移除 Beta 标签
- `components/Nav.tsx` — 未登录状态处理
- `app/globals.css` — 导出工具栏、编辑器样式
- `package.json` — 新增 `turndown` 依赖

---

## 实施任务

### Task 1: 匿名分析 API

**Files:**
- Create: `app/api/analyze/anonymous/route.ts`
- Modify: `lib/server/storage.ts` (无需修改，匿名不走存储)

- [ ] **Step 1: 创建匿名分析 API 路由**

```ts
// app/api/analyze/anonymous/route.ts
import { NextRequest } from 'next/server';
import { DOC_PROMPTS, SYSTEM_PROMPT } from '@/lib/deepseek/prompts';

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';

// Simple in-memory rate limiter: max 3 requests per IP per day
const ipRequests = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = ipRequests.get(ip);

  if (!record || now > record.resetAt) {
    ipRequests.set(ip, { count: 1, resetAt: now + 24 * 60 * 60 * 1000 });
    return true;
  }

  if (record.count >= 3) return false;
  record.count += 1;
  return true;
}

function extractDelta(data: string) {
  try {
    return JSON.parse(data).choices?.[0]?.delta?.content || '';
  } catch {
    return '';
  }
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') || 'unknown';

  if (!checkRateLimit(ip)) {
    return Response.json(
      { error: '今日免费体验次数已用完，请登录后继续使用' },
      { status: 429 }
    );
  }

  const { idea, docType } = await request.json();

  if (!idea || typeof idea !== 'string' || idea.trim().length < 10) {
    return Response.json({ error: '描述太短了' }, { status: 400 });
  }

  if (!docType || !DOC_PROMPTS[docType]) {
    return Response.json({ error: 'Unknown doc type' }, { status: 400 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let sseBuffer = '';

      try {
        const deepseekRes = await fetch(DEEPSEEK_API_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
          },
          body: JSON.stringify({
            model: 'deepseek-chat',
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              { role: 'user', content: `${DOC_PROMPTS[docType]}\n\nProduct idea:\n${idea.trim()}` },
            ],
            stream: true,
            max_tokens: 3000,
          }),
        });

        if (!deepseekRes.ok) {
          throw new Error(`DeepSeek ${deepseekRes.status}`);
        }

        const reader = deepseekRes.body?.getReader();
        if (!reader) throw new Error('Empty response body');

        const decoder = new TextDecoder();

        while (true) {
          const { done, value } = await reader.read();
          sseBuffer += decoder.decode(value || new Uint8Array(), { stream: !done });

          const lines = sseBuffer.split('\n');
          sseBuffer = lines.pop() ?? '';

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const data = line.slice(6).trim();
            if (data === '[DONE]') continue;

            const delta = extractDelta(data);
            if (delta) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta })}\n\n`));
            }
          }

          if (done) break;
        }

        if (sseBuffer.startsWith('data: ')) {
          const data = sseBuffer.slice(6).trim();
          if (data && data !== '[DONE]') {
            const delta = extractDelta(data);
            if (delta) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta })}\n\n`));
            }
          }
        }

        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: msg })}\n\n`));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
```

- [ ] **Step 2: 验证 API 路由文件正确**

```bash
cd idealens-next && npx tsc --noEmit app/api/analyze/anonymous/route.ts
```

- [ ] **Step 3: 提交**

```bash
git add app/api/analyze/anonymous/route.ts
git commit -m "feat: add anonymous analysis API with IP rate limiting"
```

---

### Task 2: Workspace 路由放开匿名访问

**Files:**
- Modify: `proxy.ts`

- [ ] **Step 1: 修改 proxy.ts，将 /workspace 从 PROTECTED 列表移除**

```ts
// proxy.ts — 修改第 7 行
const PROTECTED = ['/library'];  // 移除 '/workspace'
```

- [ ] **Step 2: 验证构建**

```bash
cd idealens-next && npm run build 2>&1 | tail -20
```

- [ ] **Step 3: 提交**

```bash
git add proxy.ts
git commit -m "feat: allow anonymous access to workspace routes"
```

---

### Task 3: 落地页匿名分析流程

**Files:**
- Modify: `app/page.tsx`

- [ ] **Step 1: 修改 handleAnalyze 函数**

将现有的登录态检查逻辑改为：已登录走原流程（POST /api/ideas），未登录走匿名流程（直接跳转 workspace 页面，URL 带 idea 参数）。

```tsx
// app/page.tsx — 替换 handleAnalyze 函数
async function handleAnalyze() {
  if (!idea.trim()) { setError('请先输入你的产品想法'); return; }
  if (idea.trim().length < 10) { setError('描述太短了，请多说几句'); return; }

  setLoading(true);
  setError('');

  // Validate idea content
  const vRes = await fetch('/api/analyze/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idea }),
  });
  const vData = await vRes.json();
  if (!vData.valid) {
    setError(vData.reason || '请输入有效的产品想法');
    setLoading(false);
    return;
  }

  // Check if user is logged in
  const userRes = await fetch('/api/auth/user');
  const userData = await userRes.json();

  if (userData.user) {
    // Logged in: original flow
    const res = await fetch('/api/ideas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: idea }),
    });

    if (res.status === 402) { router.push('/pricing'); return; }
    if (!res.ok) { setError('出错了，请重试'); setLoading(false); return; }

    const data = await res.json();
    router.push(`/workspace/${data.id}`);
  } else {
    // Anonymous: generate a temp ID and pass idea as URL param
    const tempId = 'anon_' + Date.now().toString(36);
    // Store idea text in sessionStorage for the workspace page
    sessionStorage.setItem(`anon_idea_${tempId}`, idea);
    router.push(`/workspace/${tempId}`);
  }
}
```

- [ ] **Step 2: 提交**

```bash
git add app/page.tsx
git commit -m "feat: support anonymous analysis flow on landing page"
```

---

### Task 4: Workspace 页面支持匿名加载

**Files:**
- Modify: `app/(app)/workspace/[id]/page.tsx`
- Modify: `components/workspace/useDocStream.ts`

- [ ] **Step 1: 修改 workspace page.tsx 支持匿名**

```tsx
// app/(app)/workspace/[id]/page.tsx — 替换 fetchIdea 函数内的逻辑
useEffect(() => {
  const fetchIdea = async () => {
    const { id } = await params;

    // Anonymous session
    if (id.startsWith('anon_')) {
      const storedIdea = sessionStorage.getItem(`anon_idea_${id}`);
      if (storedIdea) {
        setIdea({ id, content: storedIdea });
        setLoading(false);
        return;
      }
      router.push('/');
      return;
    }

    // Authenticated session — existing logic
    const res = await fetch(`/api/ideas/${id}`);
    if (res.status === 401) { router.push('/login'); return; }
    if (res.status === 404) { setNotFoundId(id); return; }
    const data = await res.json();
    setIdea({ id: data.id, content: data.content });
    setLoading(false);
  };

  fetchIdea();
}, [params, router]);
```

- [ ] **Step 2: 修改 useDocStream 支持匿名请求**

```ts
// components/workspace/useDocStream.ts — 修改 streamOnce 函数
const streamOnce = useCallback(async (ideaId: string, docType: string): Promise<{ ok: boolean; content: string }> => {
  const isAnonymous = ideaId.startsWith('anon_');
  const storedIdea = isAnonymous ? sessionStorage.getItem(`anon_idea_${ideaId}`) : null;

  const endpoint = isAnonymous ? '/api/analyze/anonymous' : '/api/analyze/stream';
  const body = isAnonymous
    ? { idea: storedIdea, docType }
    : { ideaId, docType };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  // ... rest of the SSE parsing logic stays the same
  if (!response.ok || !response.body) {
    return { ok: false, content: `HTTP ${response.status}` };
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullContent = '';
  let sseBuffer = '';

  while (true) {
    const { done, value } = await reader.read();
    sseBuffer += decoder.decode(value || new Uint8Array(), { stream: !done });

    const lines = sseBuffer.split('\n');
    sseBuffer = lines.pop() ?? '';

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue;
      const data = line.slice(6).trim();
      if (data === '[DONE]') break;
      try {
        const parsed = JSON.parse(data);
        if (parsed.error) return { ok: false, content: parsed.error };
        if (parsed.delta) fullContent += parsed.delta;
      } catch (_) {}
    }

    if (done) break;
  }

  if (sseBuffer.startsWith('data: ')) {
    const data = sseBuffer.slice(6).trim();
    if (data && data !== '[DONE]') {
      try {
        const parsed = JSON.parse(data);
        if (parsed.error) return { ok: false, content: parsed.error };
        if (parsed.delta) fullContent += parsed.delta;
      } catch (_) {}
    }
  }

  return { ok: true, content: fullContent };
}, []);
```

- [ ] **Step 3: 提交**

```bash
git add app/\(app\)/workspace/\[id\]/page.tsx components/workspace/useDocStream.ts
git commit -m "feat: workspace supports anonymous session with sessionStorage"
```

---

### Task 5: Nav 组件未登录状态处理

**Files:**
- Modify: `components/Nav.tsx`

- [ ] **Step 1: 修改 Nav 组件，未登录时隐藏"我的想法库"链接**

```tsx
// components/Nav.tsx — 修改链接区域（约第 76-81 行）
{user && (
  <Link href="/library" style={{ padding: '6px 14px', borderRadius: 4, fontSize: 13, color: activePath === '/library' ? 'var(--text)' : 'var(--text2)', background: activePath === '/library' ? 'var(--surface2)' : 'transparent', textDecoration: 'none' }}>
    我的想法库
  </Link>
)}
```

- [ ] **Step 2: 提交**

```bash
git add components/Nav.tsx
git commit -m "feat: hide library link for unauthenticated users"
```

---

### Task 6: 落地页示例案例展示

**Files:**
- Create: `components/landing/LandingExamples.tsx`
- Modify: `app/page.tsx`

- [ ] **Step 1: 创建 LandingExamples 组件**

```tsx
// components/landing/LandingExamples.tsx
'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

interface ExampleCase {
  id: string;
  idea: string;
  tags: string[];
  date: string;
}

const EXAMPLES: ExampleCase[] = [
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

export function LandingExamples() {
  const router = useRouter();

  return (
    <motion.section
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      style={{
        maxWidth: 900,
        width: '100%',
        margin: '0 auto',
        padding: '0 24px 120px',
      }}
    >
      <div style={{ textAlign: 'center', marginBottom: 48 }}>
        <div style={{
          fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)',
          letterSpacing: '0.1em', marginBottom: 12,
        }}>
          看看分析长什么样
        </div>
        <h2 style={{
          fontFamily: 'var(--font-display)', fontSize: 'clamp(24px, 4vw, 36px)',
          letterSpacing: '-0.5px', color: 'var(--text)',
        }}>
          真实想法，真实分析
        </h2>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: 20,
      }}>
        {EXAMPLES.map((ex, i) => (
          <motion.div
            key={ex.id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
            onClick={() => router.push(`/report/${ex.id}`)}
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: '24px 22px',
              cursor: 'pointer',
              transition: 'border-color 0.2s, box-shadow 0.2s',
            }}
            whileHover={{
              borderColor: 'var(--accent)',
              boxShadow: '0 4px 20px rgba(168, 114, 42, 0.08)',
            }}
          >
            <p style={{
              fontSize: 13, color: 'var(--text)', lineHeight: 1.65,
              marginBottom: 16,
              display: '-webkit-box',
              WebkitLineClamp: 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}>
              {ex.idea}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
              {ex.tags.map((tag) => (
                <span key={tag} style={{
                  fontFamily: 'var(--font-mono)', fontSize: 10,
                  color: 'var(--text2)', padding: '2px 8px',
                  background: 'var(--surface2)', borderRadius: 4,
                  border: '1px solid var(--border)',
                }}>
                  {tag}
                </span>
              ))}
            </div>
            <div style={{
              fontFamily: 'var(--font-mono)', fontSize: 10,
              color: 'var(--muted)', letterSpacing: '0.05em',
            }}>
              {ex.date}
            </div>
          </motion.div>
        ))}
      </div>
    </motion.section>
  );
}
```

- [ ] **Step 2: 在落地页引入 LandingExamples**

```tsx
// app/page.tsx — 在文件顶部添加 import
import { LandingExamples } from '@/components/landing/LandingExamples';

// 在 </section> 闭合标签之后、</div> 之前添加
<LandingExamples />
```

- [ ] **Step 3: 提交**

```bash
git add components/landing/LandingExamples.tsx app/page.tsx
git commit -m "feat: add example cases showcase to landing page"
```

---

### Task 7: 详细加载进度

**Files:**
- Modify: `components/workspace/DocListItem.tsx`
- Modify: `components/workspace/WorkspaceLayout.tsx`

- [ ] **Step 1: 修改 DocListItem 状态指示器**

在 `DocListItem.tsx` 的 subtitle 区域，当 status 为 `generating` 时显示动画指示器。

```tsx
// components/workspace/DocListItem.tsx — 修改 subtitle 渲染（约第 59-64 行）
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
  ) : status === 'error' ? '生成失败' : subtitle}
</div>
```

- [ ] **Step 2: 修改 WorkspaceLayout 进度文本**

在 WorkspaceLayout 的左侧 header 区域，进度条上方增加总进度提示文字。

```tsx
// components/workspace/WorkspaceLayout.tsx — 在 ProgressBar 之前添加（约第 116 行）
{isGenerating && (
  <div style={{
    fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent)',
    letterSpacing: '0.06em', marginBottom: 8,
  }}>
    正在生成第 {Object.values(docStates).filter(d => d.status === 'done').length + 1}/{DOC_SCHEMA.length} 份文档...
  </div>
)}
```

需要在 WorkspaceLayout 文件顶部添加 `import { DOC_SCHEMA } from '@/lib/schemas/docs';`。

- [ ] **Step 3: 提交**

```bash
git add components/workspace/DocListItem.tsx components/workspace/WorkspaceLayout.tsx
git commit -m "feat: detailed progress indicators during analysis generation"
```

---

### Task 8: 导出工具栏

**Files:**
- Create: `components/workspace/ExportToolbar.tsx`
- Modify: `components/workspace/ContentViewer.tsx`
- Modify: `package.json` (add `turndown` dependency)

- [ ] **Step 1: 安装 turndown 依赖**

```bash
cd idealens-next && npm install turndown && npm install -D @types/turndown
```

- [ ] **Step 2: 创建 ExportToolbar 组件**

```tsx
// components/workspace/ExportToolbar.tsx
'use client';

import { useState } from 'react';
import TurndownService from 'turndown';

interface ExportToolbarProps {
  docStates: Record<string, { status: string; content: string | null }>;
  ideaText: string;
}

export function ExportToolbar({ docStates, ideaText }: ExportToolbarProps) {
  const [toast, setToast] = useState('');

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  }

  function handlePrintPDF() {
    window.print();
  }

  function handleExportMarkdown() {
    const turndown = new TurndownService({ headingStyle: 'atx' });
    const docNames: Record<string, string> = {
      insight: '产品洞察',
      business: '商业化分析',
      tech: '技术方案',
      finance: '利润预测',
    };

    let md = `# IdeaLens 分析报告\n\n> ${ideaText}\n\n---\n\n`;

    for (const [id, name] of Object.entries(docNames)) {
      const content = docStates[id]?.content;
      if (!content) continue;
      md += `## ${name}\n\n${turndown.turndown(content)}\n\n---\n\n`;
    }

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'IdeaLens 分析报告.md';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Markdown 已下载');
  }

  async function handleCopyAll() {
    const docNames: Record<string, string> = {
      insight: '【产品洞察】',
      business: '【商业化分析】',
      tech: '【技术方案】',
      finance: '【利润预测】',
    };

    let text = `IdeaLens 分析报告\n${ideaText}\n\n`;

    for (const [id, name] of Object.entries(docNames)) {
      const content = docStates[id]?.content;
      if (!content) continue;
      // Strip HTML tags for plain text
      const plain = content.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
      text += `${name}\n${plain}\n\n`;
    }

    await navigator.clipboard.writeText(text);
    showToast('已复制到剪贴板');
  }

  const btnStyle: React.CSSProperties = {
    display: 'flex', alignItems: 'center', gap: 6,
    padding: '8px 14px', borderRadius: 6, fontSize: 12,
    border: '1px solid var(--border2)', background: 'var(--surface)',
    color: 'var(--text2)', cursor: 'pointer',
    fontFamily: 'var(--font-body)', transition: 'all 0.15s',
  };

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8,
      padding: '12px 24px',
      borderTop: '1px solid var(--border)',
      background: 'var(--surface)',
      position: 'relative',
    }}>
      <span style={{
        fontFamily: 'var(--font-mono)', fontSize: 10,
        color: 'var(--muted)', letterSpacing: '0.08em', marginRight: 8,
      }}>
        导出
      </span>
      <button onClick={handlePrintPDF} style={btnStyle}>
        PDF
      </button>
      <button onClick={handleExportMarkdown} style={btnStyle}>
        Markdown
      </button>
      <button onClick={handleCopyAll} style={btnStyle}>
        复制全部
      </button>

      {/* Toast */}
      {toast && (
        <div style={{
          position: 'absolute', bottom: '100%', left: '50%',
          transform: 'translateX(-50%)', marginBottom: 8,
          padding: '6px 16px', borderRadius: 6,
          background: 'var(--text)', color: 'var(--bg)',
          fontSize: 12, whiteSpace: 'nowrap',
          animation: 'fadeInUp 0.2s ease',
        }}>
          {toast}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: 在 ContentViewer 中集成 ExportToolbar**

```tsx
// components/workspace/ContentViewer.tsx — 顶部添加 import
import { ExportToolbar } from './ExportToolbar';

// 在 ContentViewer 函数的 return 之前，构建完整 docStates 映射
// 在 AnimatePresence 之后添加导出栏
// 约在第 173 行 </AnimatePresence> 之后添加：

{isComplete && <ExportToolbar docStates={docStates} ideaText={ideaText} />}
```

- [ ] **Step 4: 在 globals.css 添加打印样式**

```css
/* globals.css — 在文件末尾添加 */
@media print {
  nav, .workspace-sidebar, .workspace-toggle, .workspace-backdrop {
    display: none !important;
  }
  .workspace-shell {
    display: block !important;
    height: auto !important;
  }
  .workspace-content {
    overflow: visible !important;
  }
}

@keyframes fadeInUp {
  from { opacity: 0; transform: translateX(-50%) translateY(4px); }
  to { opacity: 1; transform: translateX(-50%) translateY(0); }
}
```

- [ ] **Step 5: 提交**

```bash
git add components/workspace/ExportToolbar.tsx components/workspace/ContentViewer.tsx app/globals.css package.json package-lock.json
git commit -m "feat: add export toolbar with PDF, Markdown, and copy-all"
```

---

### Task 9: 可编辑报告

**Files:**
- Create: `components/workspace/EditableDocReader.tsx`
- Modify: `store/workspace.ts`
- Modify: `components/workspace/ContentViewer.tsx`
- Modify: `components/workspace/DocListItem.tsx`

- [ ] **Step 1: 在 Zustand store 中新增 editedDocs 字段**

```ts
// store/workspace.ts — 在 WorkspaceStore 接口中添加
editedDocs: Record<string, string>;
setEditedDoc: (docId: string, content: string) => void;

// 在 initial state 中添加
editedDocs: {},

// 在 actions 中添加
setEditedDoc: (docId, content) =>
  set((s) => ({ editedDocs: { ...s.editedDocs, [docId]: content } })),

// 在 partialize 中添加
editedDocs: s.editedDocs,
```

- [ ] **Step 2: 创建 EditableDocReader 组件**

```tsx
// components/workspace/EditableDocReader.tsx
'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

interface EditableDocReaderProps {
  content: string;
  editedContent: string | undefined;
  onSave: (content: string) => void;
}

export function EditableDocReader({ content, editedContent, onSave }: EditableDocReaderProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(editedContent ?? content);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraft(editedContent ?? content);
  }, [content, editedContent]);

  const handleSave = useCallback(() => {
    if (ref.current) {
      onSave(ref.current.innerHTML);
    }
    setIsEditing(false);
  }, [onSave]);

  const handleCancel = useCallback(() => {
    setDraft(editedContent ?? content);
    setIsEditing(false);
  }, [content, editedContent]);

  useEffect(() => {
    if (!isEditing) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleCancel();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isEditing, handleCancel]);

  return (
    <div style={{ position: 'relative' }}>
      {/* Edit controls */}
      <div style={{
        display: 'flex', justifyContent: 'flex-end', gap: 8,
        marginBottom: 12,
      }}>
        {isEditing ? (
          <>
            <button onClick={handleCancel} style={ctrlBtnStyle(false)}>
              取消
            </button>
            <button onClick={handleSave} style={ctrlBtnStyle(true)}>
              保存修改
            </button>
          </>
        ) : (
          <button onClick={() => setIsEditing(true)} style={ctrlBtnStyle(false)}>
            ✎ 编辑
          </button>
        )}
      </div>

      {/* Content */}
      <div
        ref={ref}
        className="doc-content"
        contentEditable={isEditing}
        suppressContentEditableWarning
        dangerouslySetInnerHTML={{ __html: draft }}
        style={{
          outline: isEditing ? '2px solid var(--accent)' : 'none',
          borderRadius: isEditing ? 8 : 0,
          padding: isEditing ? 16 : 0,
          transition: 'outline 0.15s, padding 0.15s',
        }}
      />
    </div>
  );
}

const ctrlBtnStyle = (primary: boolean): React.CSSProperties => ({
  padding: '6px 14px',
  borderRadius: 6,
  fontSize: 12,
  fontWeight: primary ? 600 : 400,
  border: primary ? 'none' : '1px solid var(--border2)',
  background: primary ? 'var(--accent)' : 'none',
  color: primary ? '#000' : 'var(--text2)',
  cursor: 'pointer',
  fontFamily: 'var(--font-body)',
});
```

- [ ] **Step 3: 在 ContentViewer 中替换 DocReader 为 EditableDocReader**

```tsx
// components/workspace/ContentViewer.tsx — 替换 import
// 移除: import { DocReader } from './DocReader';
// 添加: import { EditableDocReader } from './EditableDocReader';

// 从 useWorkspaceStore 读取 editedDocs
import { useWorkspaceStore } from '@/store/workspace';

// 在 ContentViewer 组件内
const editedDocs = useWorkspaceStore((s) => s.editedDocs);
const setEditedDoc = useWorkspaceStore((s) => s.setEditedDoc);

// 替换约第 154 行的 <DocReader content={...} />
<EditableDocReader
  content={docStates[activeDoc.id].content!}
  editedContent={editedDocs[activeDoc.id]}
  onSave={(newContent) => setEditedDoc(activeDoc.id, newContent)}
/>
```

- [ ] **Step 4: 在 DocListItem 中添加编辑状态指示**

```tsx
// components/workspace/DocListItem.tsx — 添加 isEdited prop
interface DocListItemProps {
  // ... existing props
  isEdited?: boolean;
}

// 在组件内，status 右侧的色条旁添加编辑指示
// 约在第 67-73 行的色条 div 之前添加：
{isEdited && (
  <span style={{
    fontFamily: 'var(--font-mono)', fontSize: 9,
    color: 'var(--accent)', letterSpacing: '0.05em',
  }}>
    已编辑
  </span>
)}
```

- [ ] **Step 5: 在 DocList 中传递 isEdited prop**

```tsx
// components/workspace/DocList.tsx — 在 DocListItem 调用处添加
import { useWorkspaceStore } from '@/store/workspace';

// 在 DocList 组件内
const editedDocs = useWorkspaceStore((s) => s.editedDocs);

// 在 DocListItem 的 props 中添加
isEdited={!!editedDocs[doc.id]}
```

需要在 DocList 接口添加 `isEdited?: boolean` 到 DocListItem 的 props。

- [ ] **Step 6: 提交**

```bash
git add components/workspace/EditableDocReader.tsx store/workspace.ts components/workspace/ContentViewer.tsx components/workspace/DocListItem.tsx components/workspace/DocList.tsx
git commit -m "feat: inline editable reports with local persistence"
```

---

### Task 10: Beta 工具正式化

**Files:**
- Modify: `components/workspace/BetaTools.tsx`
- Modify: `components/workspace/ContentViewer.tsx`

- [ ] **Step 1: 在 BetaTools.tsx 中移除 Beta 标签**

```tsx
// components/workspace/BetaTools.tsx

// 修改约第 116 行：'✦ Pro 增值服务' 保持不变（已经是 Pro 标签）
// 修改约第 151 行：移除 DEV OPEN badge 的显示条件
// 修改约第 154 行：将 "PRO ONLY" 改为 "PRO"（可选，更简洁）
// 修改约第 45-49 行的 TOOLS 数组，移除 badge 字段中的 BETA 含义

// 实际只需要：
// 1. 移除 'DEV OPEN' badge 的渲染（约第 150-152 行）
//   删除或注释掉:
//   {isDev && (
//     <span style={{ padding: '2px 7px', borderRadius: 999, fontSize: 10, fontFamily: 'var(--font-mono)', background: 'rgba(45,122,79,0.12)', color: 'var(--green)' }}>DEV OPEN</span>
//   )}

// 2. 将 "PRO ONLY" 改为 "PRO"（约第 153-155 行）
```

- [ ] **Step 2: 提交**

```bash
git add components/workspace/BetaTools.tsx
git commit -m "chore: remove beta labels from pro tools"
```

---

### Task 11: 导出工具栏使用编辑后内容

**Files:**
- Modify: `components/workspace/ExportToolbar.tsx`

- [ ] **Step 1: 修改 ExportToolbar 接受 editedDocs 参数**

```tsx
// components/workspace/ExportToolbar.tsx — 修改 props 接口
interface ExportToolbarProps {
  docStates: Record<string, { status: string; content: string | null }>;
  editedDocs: Record<string, string>;
  ideaText: string;
}

// 在 handleExportMarkdown 和 handleCopyAll 中，优先使用 editedDocs
function getContent(docId: string): string | null {
  return editedDocs[docId] || docStates[docId]?.content || null;
}
```

在 `handleExportMarkdown` 中用 `getContent(id)` 替换 `docStates[id]?.content`。
在 `handleCopyAll` 中用 `getContent(id)` 替换 `docStates[id]?.content`。

- [ ] **Step 2: 在 ContentViewer 中传递 editedDocs**

```tsx
// components/workspace/ContentViewer.tsx — 修改 ExportToolbar 调用
<ExportToolbar docStates={docStates} editedDocs={editedDocs} ideaText={ideaText} />
```

- [ ] **Step 3: 提交**

```bash
git add components/workspace/ExportToolbar.tsx components/workspace/ContentViewer.tsx
git commit -m "feat: export toolbar uses edited content when available"
```

---

### Task 12: 匿名内容截断 + 注册引导

**Files:**
- Create: `components/workspace/AnonymousGate.tsx`
- Modify: `components/workspace/ContentViewer.tsx`

- [ ] **Step 1: 创建 AnonymousGate 组件**

匿名用户查看报告时，每份报告只展示前 2 段，剩余内容以模糊遮罩覆盖，底部显示注册引导。

```tsx
// components/workspace/AnonymousGate.tsx
'use client';

interface AnonymousGateProps {
  children: React.ReactNode;
  isAnonymous: boolean;
}

export function AnonymousGate({ children, isAnonymous }: AnonymousGateProps) {
  if (!isAnonymous) return <>{children}</>;

  return (
    <div style={{ position: 'relative' }}>
      {/* First ~300px visible, rest blurred */}
      <div style={{ maxHeight: 300, overflow: 'hidden' }}>
        {children}
      </div>
      {/* Gradient fade overlay */}
      <div style={{
        position: 'absolute',
        top: 120,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'linear-gradient(to bottom, transparent 0%, var(--bg) 60%)',
        pointerEvents: 'none',
        zIndex: 2,
      }} />
      {/* CTA overlay */}
      <div style={{
        position: 'relative',
        zIndex: 3,
        textAlign: 'center',
        padding: '40px 24px 24px',
        marginTop: -40,
      }}>
        <p style={{
          fontSize: 14, color: 'var(--text)', fontWeight: 500, marginBottom: 8,
        }}>
          登录后查看完整报告
        </p>
        <p style={{
          fontSize: 12, color: 'var(--text2)', marginBottom: 20, lineHeight: 1.6,
        }}>
          注册免费，每月可进行 3 次完整分析
        </p>
        <a
          href={`/login?next=${encodeURIComponent(window.location.pathname)}`}
          style={{
            display: 'inline-block',
            padding: '10px 28px',
            background: 'var(--accent)',
            color: '#000',
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 600,
            textDecoration: 'none',
            transition: 'background 0.15s',
          }}
        >
          登录解锁完整报告
        </a>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 在 ContentViewer 中集成 AnonymousGate**

```tsx
// components/workspace/ContentViewer.tsx — 添加 import
import { AnonymousGate } from './AnonymousGate';

// 在 ContentViewer props 中添加 isAnonymous
interface ContentViewerProps {
  // ... existing props
  isAnonymous?: boolean;
}

// 在报告文档页渲染处（约第 131-171 行），用 AnonymousGate 包裹 DocReader 部分
{activeDoc && docStates[activeDoc.id]?.content && (
  <div style={{ padding: '40px 48px 60px', maxWidth: 760 }}>
    {/* header 部分不变 */}
    <AnonymousGate isAnonymous={!!isAnonymous}>
      <EditableDocReader
        content={docStates[activeDoc.id].content!}
        editedContent={editedDocs[activeDoc.id]}
        onSave={(newContent) => setEditedDoc(activeDoc.id, newContent)}
      />
    </AnonymousGate>
    {/* nav 部分不变 */}
  </div>
)}
```

- [ ] **Step 3: 在 WorkspaceLayout 中传递 isAnonymous**

```tsx
// components/workspace/WorkspaceLayout.tsx — 检测匿名状态并传递
const isAnonymous = ideaId.startsWith('anon_');

// 在 ContentViewer 调用处添加
<ContentViewer
  ideaText={ideaText}
  activeDocId={activeDocId}
  docStates={docStates}
  isComplete={isComplete}
  isAnonymous={isAnonymous}
  onSelectDoc={handleSelectDoc}
/>
```

- [ ] **Step 4: 提交**

```bash
git add components/workspace/AnonymousGate.tsx components/workspace/ContentViewer.tsx components/workspace/WorkspaceLayout.tsx
git commit -m "feat: content truncation with login gate for anonymous users"
```

---

## 执行顺序

按以下顺序执行可保证每一步都独立可验证：

1. **Task 1** — 匿名 API（后端基础）
2. **Task 2** — 路由放开（中间件）
3. **Task 3** — 落地页流程（前端入口）
4. **Task 4** — Workspace 匿名加载（前端接收）
5. **Task 5** — Nav 未登录状态（UI 细节）
6. **Task 6** — 示例案例展示（落地页增长）
7. **Task 7** — 详细加载进度（体验优化）
8. **Task 8** — 导出工具栏（功能增强）
9. **Task 9** — 可编辑报告（功能增强）
10. **Task 10** — Beta 工具正式化（清理）
11. **Task 11** — 导出集成编辑内容（联调）
12. **Task 12** — 匿名内容截断 + 注册引导（转化漏斗）

## 验证方式

由于项目无测试套件，每项 Task 完成后通过 `npm run build` 验证编译，然后手动测试：

- 匿名流程：清除 cookie 访问落地页 → 输入想法 → 确认跳转到 workspace 并流式生成
- 注册解锁：匿名看到截断内容 → 点击登录 → 确认内容展开（需 Task 9 后统一测试）
- 案例展示：落地页底部确认 3 个案例卡片显示
- 进度指示：生成过程中确认左侧文档列表显示动画
- 导出：确认 PDF/Markdown/复制功能正常
- 编辑：点击编辑按钮 → 修改内容 → 保存 → 刷新确认持久化
