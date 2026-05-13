# IdeaCraft 上线前修复 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 修复品牌不一致、登录跳转、移动端适配、落地页转化、工作区体验、定价页对比等 8 项问题，达到可上线状态。

**Architecture:** 8 项独立 UI/UX 修复，无架构变更，每个任务修改 1-3 个文件，可独立完成和验证。

**Tech Stack:** Next.js 16 App Router, React 19, Zustand, CSS variables, framer-motion

---

## File Map

| 文件 | 被哪些任务修改 |
|------|--------------|
| `components/Nav.tsx` | T1, T4, T8 |
| `app/(auth)/login/page.tsx` | T2 |
| `app/(auth)/signup/page.tsx` | T2 |
| `app/page.tsx` | T3 |
| `components/landing/HowItWorks.tsx` | T3 (新建) |
| `components/workspace/WorkspaceLayout.tsx` | T5, T7 |
| `components/workspace/DocListItem.tsx` | T7 |
| `app/pricing/page.tsx` | T6 |
| `components/workspace/ExportToolbar.tsx` | T1 |
| `components/landing/example-data.ts` | T1 |

---

### Task 1: 品牌统一 IdeaLens → IdeaCraft

**Files:**
- Modify: `components/Nav.tsx`
- Modify: `components/workspace/ExportToolbar.tsx`
- Modify: `components/landing/example-data.ts`

- [ ] **Step 1: 修改 Nav logo**

`components/Nav.tsx` L61，将 logo 文字从 IdeaLens 改为 IdeaCraft：

```tsx
<Link href="/" style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--text)', letterSpacing: '-0.5px', textDecoration: 'none' }}>
  Idea<span style={{ color: 'var(--accent)' }}>Craft</span>
</Link>
```

- [ ] **Step 2: 修改 ExportToolbar 导出文件名**

`components/workspace/ExportToolbar.tsx`，搜索所有 `IdeaLens` 替换为 `IdeaCraft`：
- L37: `# IdeaCraft 分析报告`
- handleExportMarkdown: `a.download = 'IdeaCraft 分析报告.md'`

- [ ] **Step 3: 修改 example-data 报告标题**

`components/landing/example-data.ts`，搜索 `IdeaLens` 替换为 `IdeaCraft`。包括：
- ex1 insight 报告标题中的 `IdeaLens 分析报告`
- ex2 和 ex3 同理（如有的话）

- [ ] **Step 4: 验证**

Run: `grep -r "IdeaLens" components/ --include="*.tsx" --include="*.ts"`，预期无结果。

---

### Task 2: 登录后跳转 ?next= 参数

**Files:**
- Modify: `app/(auth)/login/page.tsx`
- Modify: `app/(auth)/signup/page.tsx`

- [ ] **Step 1: 修改 login 页面**

`app/(auth)/login/page.tsx`，添加 `useSearchParams` 读取 next 参数，登录成功后跳转到该路径：

```tsx
import { useSearchParams } from 'next/navigation';

// 在组件内:
const searchParams = useSearchParams();
const next = searchParams.get('next') || '/';

// 登录成功后:
router.push(next);
```

- [ ] **Step 2: 修改 signup 页面**

`app/(auth)/signup/page.tsx`，同上处理。

- [ ] **Step 3: 验证**

手动测试：访问 `/login?next=/library`，登录后应跳转到 `/library` 而非 `/`。

---

### Task 3: 落地页「如何使用」+ 社会证明

**Files:**
- Create: `components/landing/HowItWorks.tsx`
- Modify: `app/page.tsx`

- [ ] **Step 1: 创建 HowItWorks 组件**

新建 `components/landing/HowItWorks.tsx`：

```tsx
'use client';

import { motion } from 'framer-motion';

const STEPS = [
  { icon: '◎', title: '输入想法', desc: '用一句话描述你的产品想法' },
  { icon: '◈', title: 'AI 深度分析', desc: '4 份专业报告同时生成，实时可见' },
  { icon: '◇', title: '获得洞察', desc: '产品洞察、商业化、技术方案、利润预测' },
];

export default function HowItWorks() {
  return (
    <section style={{ padding: '80px 24px', maxWidth: 900, margin: '0 auto' }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.5 }}
        style={{ textAlign: 'center', marginBottom: 48 }}
      >
        <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', letterSpacing: '0.05em', marginBottom: 12 }}>
          3 步获得专业分析
        </p>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(24px, 3vw, 36px)', lineHeight: 1.2, letterSpacing: '-0.5px' }}>
          简单三步，想清楚再动手
        </h2>
      </motion.div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 32 }}>
        {STEPS.map((step, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.4, delay: i * 0.1 }}
            style={{ textAlign: 'center' }}
          >
            <div style={{
              width: 48, height: 48, borderRadius: 12,
              background: 'var(--surface)', border: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px', fontSize: 20, color: 'var(--accent)',
            }}>
              {step.icon}
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--muted)', letterSpacing: '0.1em', marginBottom: 6 }}>
              STEP {String(i + 1).padStart(2, '0')}
            </div>
            <h3 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)', margin: '0 0 6px' }}>{step.title}</h3>
            <p style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.6, margin: 0 }}>{step.desc}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 2: 在落地页添加社会证明**

`app/page.tsx`，在 textarea 输入框区域下方（`</motion.div>` 闭合标签之后、error 信息之前），添加社会证明条：

```tsx
<motion.p
  initial={{ opacity: 0 }}
  animate={{ opacity: 1 }}
  transition={{ delay: 0.3 }}
  style={{ marginTop: 20, fontSize: 12, color: 'var(--muted)', textAlign: 'center' }}
>
  已有 1,200+ 位独立开发者使用 IdeaCraft
</motion.p>
```

- [ ] **Step 3: 在落地页渲染 HowItWorks**

`app/page.tsx`，import `HowItWorks`，在 `<LandingExamples />` 之前渲染：

```tsx
import HowItWorks from '@/components/landing/HowItWorks';

// 在 JSX 中，LandingExamples 之前:
<HowItWorks />
<LandingExamples />
```

---

### Task 4: Nav 移动端汉堡菜单

**Files:**
- Modify: `components/Nav.tsx`

- [ ] **Step 1: 添加汉堡菜单状态和按钮**

`components/Nav.tsx`，在组件内添加 `const [mobileOpen, setMobileOpen] = useState(false);`

在 nav 元素内（右侧链接区域之后），添加汉堡按钮：

```tsx
<button
  onClick={() => setMobileOpen(v => !v)}
  className="nav-hamburger"
  style={{
    display: 'none', alignItems: 'center', justifyContent: 'center',
    width: 32, height: 32, borderRadius: 6, background: 'none',
    border: '1px solid var(--border2)', cursor: 'pointer',
    fontSize: 16, color: 'var(--text2)', marginLeft: 'auto',
  }}
>
  {mobileOpen ? '✕' : '☰'}
</button>
```

- [ ] **Step 2: 添加移动端菜单面板**

在 nav 元素内部末尾，添加移动端菜单（`mobileOpen` 时显示）：

```tsx
{mobileOpen && (
  <div style={{
    position: 'fixed', top: 56, left: 0, right: 0, bottom: 0,
    background: 'var(--surface)', borderBottom: '1px solid var(--border)',
    zIndex: 99, padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: 4,
    overflowY: 'auto',
  }}>
    <Link href="/" onClick={() => setMobileOpen(false)} style={mobileLinkStyle}>分析新想法</Link>
    {user && <Link href="/library" onClick={() => setMobileOpen(false)} style={mobileLinkStyle}>我的想法库</Link>}
    <Link href="/pricing" onClick={() => setMobileOpen(false)} style={mobileLinkStyle}>定价</Link>
    {user ? (
      <button onClick={handleSignOut} style={{ ...mobileLinkStyle, color: 'var(--red)', textAlign: 'left', width: '100%' }}>退出登录</button>
    ) : (
      <Link href="/login" onClick={() => setMobileOpen(false)} style={{ ...mobileLinkStyle, color: 'var(--accent)', fontWeight: 600 }}>登录</Link>
    )}
  </div>
)}
```

其中 `mobileLinkStyle`：
```tsx
const mobileLinkStyle: React.CSSProperties = {
  display: 'block', padding: '14px 0', fontSize: 15, color: 'var(--text)',
  textDecoration: 'none', borderBottom: '1px solid var(--border)',
};
```

- [ ] **Step 3: 添加 CSS 响应式规则**

`app/globals.css`，在现有 media queries 附近添加：

```css
/* Nav mobile */
.nav-links { display: flex; }
.nav-hamburger { display: none; }

@media (max-width: 767px) {
  .nav-links { display: none !important; }
  .nav-hamburger { display: flex !important; }
}
```

- [ ] **Step 4: 给链接区域加 className**

`components/Nav.tsx`，给包裹右侧链接的 div 加 `className="nav-links"`：

```tsx
<div className="nav-links" style={{ marginLeft: 'auto', display: 'flex', gap: 4, alignItems: 'center' }}>
```

---

### Task 5: 工作区匿名提示 + 保存按钮

**Files:**
- Modify: `components/workspace/WorkspaceLayout.tsx`

- [ ] **Step 1: 添加匿名提示条**

`components/workspace/WorkspaceLayout.tsx`，在 workspace-shell div 内部最上方，sidebar 和 content 之前，当 `isAnonymous` 时显示提示条：

```tsx
{isAnonymous && (
  <div style={{
    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10,
    padding: '10px 20px',
    background: 'rgba(245,158,11,0.08)',
    borderBottom: '1px solid rgba(245,158,11,0.2)',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    fontSize: 12, color: 'var(--text2)',
  }}>
    <span>当前为试用模式，数据仅保存在当前标签页。关闭后将丢失。</span>
    <a href={`/login?next=/workspace/${ideaId}`} style={{ color: 'var(--accent)', fontWeight: 600, textDecoration: 'none', flexShrink: 0, marginLeft: 16 }}>
      登录并保存 →
    </a>
  </div>
)}
```

- [ ] **Step 2: 修改 footer 保存按钮**

`components/workspace/WorkspaceLayout.tsx`，找到 isComplete 块中的「保存到想法库」链接：

```tsx
// 修改前:
<a href="/library" style={{ ... }}>保存到想法库</a>

// 修改后:
{isAnonymous ? (
  <a href={`/login?next=/workspace/${ideaId}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px 16px', background: 'var(--accent)', color: '#000', borderRadius: 6, fontSize: 12.5, fontWeight: 600, textDecoration: 'none' }}>
    登录并保存
  </a>
) : (
  <a href="/library" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px 16px', background: 'var(--accent)', color: '#000', borderRadius: 6, fontSize: 12.5, fontWeight: 600, textDecoration: 'none' }}>
    返回想法库
  </a>
)}
```

- [ ] **Step 3: 调整布局为匿名提示留出空间**

匿名提示条是 `position: absolute`，需要给 workspace-content 加 `paddingTop` 偏移。或者改提示条为 flex 布局自然排列在顶部。

推荐改提示条为非 absolute，让它自然排列在 workspace-shell 的顶部。修改 workspace-shell 内部结构：

```tsx
<div className="workspace-shell">
  {isAnonymous && (
    <div style={{ /* 提示条，去掉 position: absolute */ }}>
      ...
    </div>
  )}
  {/* sidebar + content 保持 flex 布局 */}
</div>
```

需要给 `.workspace-shell` 加 `flex-wrap: wrap`，让提示条独占一行。

---

### Task 6: 定价页功能对比表

**Files:**
- Modify: `app/pricing/page.tsx`

- [ ] **Step 1: 在定价卡片下方添加对比表**

`app/pricing/page.tsx`，在两个 pricing card 区域之后、`</section>` 之前，添加对比表：

```tsx
<div style={{ marginTop: 80, maxWidth: 700, marginLeft: 'auto', marginRight: 'auto' }}>
  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, textAlign: 'center', marginBottom: 32 }}>
    功能对比
  </h3>
  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
    <thead>
      <tr style={{ borderBottom: '2px solid var(--border)' }}>
        <th style={{ textAlign: 'left', padding: '12px 16px', color: 'var(--text2)', fontWeight: 500 }}>功能</th>
        <th style={{ textAlign: 'center', padding: '12px 16px', color: 'var(--text2)', fontWeight: 500 }}>免费版</th>
        <th style={{ textAlign: 'center', padding: '12px 16px', color: 'var(--accent)', fontWeight: 600 }}>Pro</th>
      </tr>
    </thead>
    <tbody>
      {[
        ['每月分析次数', '3 次', '无限'],
        ['专业分析报告', '4 份', '4 份'],
        ['报告导出 (PDF/Markdown)', '✓', '✓'],
        ['历史报告查看', '✓', '✓'],
        ['分享链接', '—', '✓'],
        ['优先生成速度', '—', '✓'],
        ['Beta 工具（PPT/海报/Prompt）', '—', '✓'],
        ['产品控制台', '—', '✓'],
      ].map(([feature, free, pro], i) => (
        <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
          <td style={{ padding: '12px 16px', color: 'var(--text)' }}>{feature}</td>
          <td style={{ padding: '12px 16px', textAlign: 'center', color: free === '—' ? 'var(--muted)' : 'var(--text2)' }}>{free}</td>
          <td style={{ padding: '12px 16px', textAlign: 'center', color: pro === '—' ? 'var(--muted)' : 'var(--text)', fontWeight: 500 }}>{pro}</td>
        </tr>
      ))}
    </tbody>
  </table>
</div>
```

- [ ] **Step 2: 移除「即将推出：团队协作」**

找到 Pro 功能列表中的「即将推出：团队协作」行并删除。

---

### Task 7: 单篇文档重试按钮

**Files:**
- Modify: `components/workspace/WorkspaceLayout.tsx`
- Modify: `components/workspace/ContentViewer.tsx`

- [ ] **Step 1: 暴露 streamDoc 给 WorkspaceLayout**

`components/workspace/WorkspaceLayout.tsx`，从 `useWorkspace` 返回值中获取 `streamDoc`（已在 store 中）。需要从 `useDocStream` 导入 `streamDoc` 并传给 ContentViewer。

在 WorkspaceLayout 中：

```tsx
import { useDocStream } from './useDocStream';
// ...
const { streamDoc } = useDocStream();
```

给 ContentViewer 添加 `onRetry` prop：

```tsx
interface ContentViewerProps {
  // ... existing props
  onRetry?: (docId: string) => void;
}
```

- [ ] **Step 2: 在 ContentViewer 错误状态添加重试按钮**

`components/workspace/ContentViewer.tsx`，在 activeDoc 存在但状态为 error 时，显示重试按钮。

在报告文档页区域，当 `docStates[activeDoc.id]?.status === 'error'` 时，显示错误信息和重试按钮：

```tsx
{activeDoc && docStates[activeDoc.id]?.status === 'error' && (
  <div style={{ padding: '40px 48px 60px', maxWidth: 760 }}>
    <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32, letterSpacing: '-0.5px', marginBottom: 8 }}>
      {activeDoc.title}
    </h1>
    <div style={{ padding: 20, background: 'var(--red-bg)', borderRadius: 8, border: '1px solid rgba(190,58,58,0.2)' }}>
      <p style={{ fontSize: 14, color: 'var(--red)', marginBottom: 12 }}>
        生成失败：{docStates[activeDoc.id].errorMsg || '未知错误'}
      </p>
      {onRetry && (
        <button onClick={() => onRetry(activeDoc.id)} style={{
          padding: '8px 20px', background: 'var(--accent)', color: '#000',
          borderRadius: 6, fontSize: 13, fontWeight: 600, border: 'none', cursor: 'pointer',
          fontFamily: 'var(--font-body)',
        }}>
          重新生成
        </button>
      )}
    </div>
  </div>
)}
```

- [ ] **Step 3: 实现 onRetry 回调**

`components/workspace/WorkspaceLayout.tsx`，传递 onRetry：

```tsx
<ContentViewer
  // ... existing props
  onRetry={(docId) => {
    const index = DOC_SCHEMA.findIndex(d => d.id === docId);
    if (index >= 0) streamDoc(ideaId, docId, index, DOC_SCHEMA.length);
  }}
/>
```

---

### Task 8: Nav 下拉菜单精简

**Files:**
- Modify: `components/Nav.tsx`

- [ ] **Step 1: 精简下拉菜单内容**

`components/Nav.tsx`，找到 menuOpen 下拉菜单中的链接区域（L130-147），删除重复的「分析新想法」和「我的想法库」链接。

修改后的下拉菜单只保留：
1. 用户邮箱区（保持不变）
2. 升级 Pro 链接（仅免费用户显示）
3. 退出登录按钮

```tsx
{menuOpen && (
  <>
    <div onClick={() => setMenuOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 10 }} />
    <div style={{
      position: 'absolute', top: 40, right: 0, zIndex: 20,
      background: 'var(--surface)', border: '1px solid var(--border)',
      borderRadius: 8, minWidth: 200, boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
      overflow: 'hidden',
    }}>
      <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 2 }}>已登录</div>
        <div style={{ fontSize: 13, color: 'var(--text)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{email}</div>
      </div>
      {user?.subscription !== 'pro' && (
        <Link href="/pricing" onClick={() => setMenuOpen(false)} style={{ display: 'block', padding: '11px 16px', fontSize: 13, color: 'var(--accent)', textDecoration: 'none', borderBottom: '1px solid var(--border)', fontWeight: 600 }}
          onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface2)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
        >
          升级 Pro
        </Link>
      )}
      <button
        onClick={handleSignOut}
        style={{ display: 'block', width: '100%', textAlign: 'left', padding: '11px 16px', fontSize: 13, color: 'var(--red)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)' }}
        onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface2)')}
        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
      >
        退出登录
      </button>
    </div>
  </>
)}
```

- [ ] **Step 2: 验证**

检查下拉菜单：已登录用户只看到邮箱 + 退出（Pro 用户）或邮箱 + 升级 Pro + 退出（免费用户）。

---

## Self-Review

1. **Spec coverage:** 所有 8 项改动都有对应 Task ✅
2. **Placeholder scan:** 无 TBD/TODO ✅
3. **Type consistency:** Task 7 的 onRetry prop 签名与 Task 7 Step 3 的调用一致 ✅
