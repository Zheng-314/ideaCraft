# IdeaCraft 上线前修复设计

> **Goal:** 修复品牌不一致、登录跳转、移动端适配、落地页转化、工作区体验、定价页对比等 8 项问题，达到可上线状态。

**Tech Stack:** Next.js 16 App Router, React 19, Zustand, CSS variables, framer-motion

---

## 改动清单

| # | 改动 | 涉及文件 | 复杂度 |
|---|------|---------|--------|
| 1 | 品牌统一 IdeaLens → IdeaCraft | Nav, ExportToolbar, ContentViewer, example-data | 简单 |
| 2 | 登录后跳转 ?next= | login/page.tsx, signup/page.tsx | 简单 |
| 3 | 落地页「如何使用」+ 社会证明 | page.tsx 或新组件 | 中等 |
| 4 | Nav 移动端汉堡菜单 | Nav.tsx | 中等 |
| 5 | 工作区匿名提示 + 保存按钮 | WorkspaceLayout.tsx | 简单 |
| 6 | 定价页功能对比表 | pricing/page.tsx | 中等 |
| 7 | 单篇文档重试按钮 | WorkspaceLayout / useDocStream | 中等 |
| 8 | Nav 下拉菜单精简 | Nav.tsx | 简单 |

---

## 1. 品牌统一：IdeaLens → IdeaCraft

所有 UI 文本中的 "IdeaLens" 替换为 "IdeaCraft"。

**改动点：**
- `components/Nav.tsx` L61: `<span>Idea</span><span>Lens</span>` → `Idea<span>Craft</span>`
- `components/workspace/ExportToolbar.tsx`: 导出文件名 `IdeaLens 分析报告` → `IdeaCraft 分析报告`
- `components/workspace/ContentViewer.tsx`: `buildHtmlWrapper` 中 `IdeaCraft AI` 保持不变（已经是）
- `components/landing/example-data.ts`: 报告标题中的 `IdeaLens` → `IdeaCraft`

`app/layout.tsx` title 和 `login/page.tsx` 已经是 "IdeaCraft"，不用改。Zustand localStorage key `ideacraft-workspace` 已经正确。

---

## 2. 登录后跳转 ?next= 参数

**当前问题：** `proxy.ts` 跳转到 `/login?next=/library`，但 login/signup 页面成功后 `router.push('/')` 忽略了 next 参数。

**方案：** 在 login 和 signup 页面读取 `useSearchParams().get('next')`，登录成功后优先跳转到该路径。

```
// login/page.tsx & signup/page.tsx
import { useSearchParams } from 'next/navigation';
const searchParams = useSearchParams();
const next = searchParams.get('next') || '/';
// 成功后: router.push(next);
```

---

## 3. 落地页：「如何使用」+ 社会证明

**「如何使用」区域：** 在 textarea hero 区下方、案例区域上方插入。

- 水平 3 列布局，每列：icon + 步骤标题 + 一句话说明
- 步骤 1：输入想法 — 「用一句话描述你的产品想法」
- 步骤 2：AI 深度分析 — 「4 份专业报告同时生成，实时可见」
- 步骤 3：获得洞察 — 「产品洞察、商业化、技术方案、利润预测」
- 列之间用箭头或连接线
- 响应式：768px 以下纵向堆叠

**社会证明条：** 放在 hero 区域底部（textarea 下方），一行小字：「已有 1,200+ 位独立开发者使用 IdeaCraft」

---

## 4. Nav 移动端汉堡菜单

**断点：** 768px

**方案：**
- 768px 以下：隐藏右侧链接区域，显示汉堡按钮（☰）
- 点击展开全宽下拉菜单，覆盖在 nav 下方
- 菜单内容：分析新想法、我的想法库（登录态）、定价、登录/用户信息
- 点击菜单项或外部区域关闭
- 用 CSS `@media (max-width: 767px)` + React state 控制

**CSS 结构：**
```css
@media (max-width: 767px) {
  .nav-links { display: none; }
  .nav-hamburger { display: flex; }
}
.nav-hamburger { display: none; }
```

---

## 5. 工作区：匿名提示 + 保存按钮

**匿名提示条：** WorkspaceLayout 顶部（sidebar header 下方或 content 区域顶部），当 `ideaId.startsWith('anon_')` 时显示：
- 背景：amber 色调 `rgba(245,158,11,0.08)`，边框 `rgba(245,158,11,0.2)`
- 文字：「当前为试用模式，数据仅保存在当前标签页。关闭后将丢失。」
- 右侧 CTA：「登录并保存」→ 跳转 `/login?next=/workspace/{id}`

**保存按钮修改（WorkspaceLayout footer）：**
- 登录用户：「保存到想法库」→ 改文案为「返回想法库」，行为不变（跳 /library）
- 匿名用户：「保存到想法库」→ 改文案为「登录并保存」，跳 `/login?next=/workspace/{id}`

---

## 6. 定价页功能对比表

**方案：** 在两个定价卡片下方增加一个功能对比表。

表格结构：
| 功能 | 免费版 | Pro |
|------|--------|-----|
| 每月分析次数 | 3 次 | 无限 |
| 专业分析报告 | 4 份 | 4 份 |
| 报告导出 (PDF/Markdown) | ✓ | ✓ |
| 历史报告查看 | ✓ | ✓ |
| 分享链接 | — | ✓ |
| 优先生成速度 | — | ✓ |
| Beta 工具（PPT/海报/Prompt） | — | ✓ |
| 产品控制台 | — | ✓ |

删除「即将推出：团队协作」行。用 checkmark (✓) 和 dash (—) 表示支持与否。

---

## 7. 单篇文档重试按钮

**当前问题：** 文档生成失败后只有全页刷新重试。

**方案：** 在 WorkspaceLayout 中，当某个 doc 状态为 `error` 且不在生成中时，在 sidebar 的错误区域或 content 区域显示单篇重试按钮。

**实现：**
- 在 DocListItem 或 ContentViewer 的错误状态区域加「重试」按钮
- 点击调用 `streamDoc(ideaId, docId, index, total)` 重新生成单篇
- 需要在 `useDocStream` 中暴露 `streamDoc` 给外部调用

**数据流：** 按钮 → `streamDoc(ideaId, docId)` → SSE streaming → store 更新

---

## 8. Nav 下拉菜单精简

**当前问题：** 下拉菜单重复了顶部导航的链接。

**修改：** 下拉菜单只保留：
1. 用户邮箱（展示区，不可点击）
2. 升级 Pro（仅免费用户显示，已订阅则隐藏）
3. 退出登录

移除：「分析新想法」和「我的想法库」（顶部已有）。

---

## 自检

- [x] 无 TBD/TODO 占位符
- [x] 无内部矛盾（品牌名统一为 IdeaCraft）
- [x] 范围可控，8 项独立改动，无架构变更
- [x] 无歧义要求
