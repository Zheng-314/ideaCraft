# 全国产化迁移实施方案

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 去掉所有海外依赖（Supabase、Stripe），用腾讯云 PostgreSQL + JWT 自建认证 + Prisma ORM 替代，实现全国产化部署，准备免费上线。

**Architecture:** 用 Prisma ORM 操作腾讯云 PostgreSQL（部署在轻量应用服务器上的 Docker 容器），JWT 令牌存 httpOnly cookie 做认证，bcrypt 哈希密码。API 路由全部改写为 Prisma 查询。前端组件不改（API 接口不变）。

**Tech Stack:** Next.js 16, Prisma ORM, PostgreSQL 16 (Docker), jsonwebtoken, bcryptjs

---

## 当前状态

**要删掉的依赖：**
- `@supabase/ssr`, `@supabase/supabase-js` — Supabase 客户端
- `@stripe/stripe-js`, `stripe` — Stripe 支付
- `html2pdf.js` — 已不再使用
- `lib/server/storage.ts` — 文件存储
- `lib/supabase/` — Supabase 客户端封装
- `app/api/stripe/` — Stripe API 路由
- `supabase/` — schema.sql（迁移到 Prisma）

**要新建的：**
- `prisma/schema.prisma` — 数据库 schema
- `lib/db.ts` — Prisma 客户端单例
- `lib/auth.ts` — JWT 认证工具

**要改写的 API 路由（共 8 个）：**
- `app/api/auth/login/route.ts`
- `app/api/auth/signup/route.ts`
- `app/api/auth/logout/route.ts`
- `app/api/auth/user/route.ts`
- `app/api/ideas/route.ts`
- `app/api/ideas/[id]/route.ts`
- `app/api/analyze/stream/route.ts`
- `app/api/ideas/migrate/route.ts`

**前端不需要改的：** 登录/注册页面、落地页、Nav、Workspace 所有组件——它们调的 API 接口不变，只是后端实现换了。

---

## Task 1: 安装依赖 + 初始化 Prisma

**Files:** `package.json`, `prisma/schema.prisma`

- [ ] **Step 1: 安装新依赖**

```bash
npm install prisma @prisma/client jsonwebtoken bcryptjs
npm install -D @types/jsonwebtoken @types/bcryptjs
```

- [ ] **Step 2: 卸载不再需要的依赖**

```bash
npm uninstall @supabase/ssr @supabase/supabase-js @stripe/stripe-js stripe html2pdf.js
```

- [ ] **Step 3: 初始化 Prisma**

```bash
npx prisma init
```

这会创建 `prisma/schema.prisma` 和更新 `.env` 中的 `DATABASE_URL`。

- [ ] **Step 4: 更新 `.env.local`**

```
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/ideacraft"
JWT_SECRET="生成一个随机字符串至少32位"
DEEPSEEK_API_KEY="你的deepseek key"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

- [ ] **Step 5: 更新 `.env.example`**

```
DATABASE_URL="postgresql://postgres:password@localhost:5432/ideacraft"
JWT_SECRET="your-jwt-secret-at-least-32-chars"
DEEPSEEK_API_KEY=""
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

---

## Task 2: 定义 Prisma Schema

**Files:** `prisma/schema.prisma`

- [ ] **Step 1: 写入 schema**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id                String   @id @default(cuid())
  email             String   @unique
  password          String
  plan              String   @default("free")
  analysesThisMonth Int      @default(0)
  monthResetAt      DateTime @default(now())
  createdAt         DateTime @default(now())
  ideas             Idea[]
}

model Idea {
  id         String     @id @default(cuid())
  userId     String
  content    String
  title      String?
  status     String     @default("generating")
  isPublic   Boolean    @default(false)
  shareToken String?    @unique
  createdAt  DateTime   @default(now())
  updatedAt  DateTime   @updatedAt
  user       User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  documents  Document[]

  @@index([userId])
  @@index([shareToken])
}

model Document {
  id        String   @id @default(cuid())
  ideaId    String
  docType   String
  content   String?
  status    String   @default("pending")
  errorMsg  String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  idea      Idea     @relation(fields: [ideaId], references: [id], onDelete: Cascade)

  @@unique([ideaId, docType])
  @@index([ideaId])
}
```

- [ ] **Step 2: 生成 Prisma Client**

```bash
npx prisma generate
```

- [ ] **Step 3: 创建数据库并应用 schema**

在腾讯云轻量服务器上用 Docker 启动 PostgreSQL（参考 deploy/DEPLOY.md），然后：

```bash
npx prisma db push
```

开发环境也可以用本地 Docker：
```bash
docker run -d --name ideacraft-pg -e POSTGRES_PASSWORD=localpass -e POSTGRES_DB=ideacraft -p 5432:5432 postgres:16
```

- [ ] **Step 4: 验证表已创建**

```bash
npx prisma studio
```

应该能看到 `User`, `Idea`, `Document` 三张表。

---

## Task 3: 创建数据库客户端和认证工具

**Files:** Create `lib/db.ts`, Create `lib/auth.ts`

- [ ] **Step 1: 创建 Prisma 客户端单例**

```typescript
// lib/db.ts
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
```

- [ ] **Step 2: 创建 JWT 认证工具**

```typescript
// lib/auth.ts
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';

const JWT_SECRET = process.env.JWT_SECRET!;
const COOKIE_NAME = 'ideacraft_session';
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

export function createToken(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: MAX_AGE });
}

export function verifyToken(token: string): string | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    return decoded.userId;
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, createToken(userId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: MAX_AGE,
    path: '/',
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getSessionUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}
```

- [ ] **Step 3: 验证编译通过**

```bash
npm run typecheck
```

---

## Task 4: 改写认证 API 路由

**Files:**
- `app/api/auth/login/route.ts`
- `app/api/auth/signup/route.ts`
- `app/api/auth/logout/route.ts`
- `app/api/auth/user/route.ts`

- [ ] **Step 1: 改写登录路由**

```typescript
// app/api/auth/login/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyPassword, setSessionCookie } from '@/lib/auth';

export async function POST(request: NextRequest) {
  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: '请求格式错误' }, { status: 400 });
  }

  const { email, password } = body;

  if (!email || !password) {
    return NextResponse.json({ message: '请输入邮箱和密码' }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !verifyPassword(password, user.password)) {
    return NextResponse.json({ message: '邮箱或密码错误' }, { status: 401 });
  }

  await setSessionCookie(user.id);

  return NextResponse.json({
    success: true,
    user: { id: user.id, email: user.email, subscription: user.plan },
  });
}
```

- [ ] **Step 2: 改写注册路由**

```typescript
// app/api/auth/signup/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { hashPassword, setSessionCookie } from '@/lib/auth';

export async function POST(request: NextRequest) {
  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: '请求格式错误' }, { status: 400 });
  }

  const { email, password } = body;

  if (!email || !password) {
    return NextResponse.json({ message: '请输入邮箱和密码' }, { status: 400 });
  }

  if (password.length < 6) {
    return NextResponse.json({ message: '密码至少 6 位' }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ message: '该邮箱已注册' }, { status: 409 });
  }

  const user = await prisma.user.create({
    data: {
      email,
      password: hashPassword(password),
    },
  });

  await setSessionCookie(user.id);

  return NextResponse.json({
    success: true,
    user: { id: user.id, email: user.email, subscription: user.plan },
  });
}
```

- [ ] **Step 3: 改写用户信息路由**

```typescript
// app/api/auth/user/route.ts
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ user: null });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, plan: true },
  });

  if (!user) return NextResponse.json({ user: null });

  return NextResponse.json({
    user: { id: user.id, email: user.email, subscription: user.plan },
  });
}
```

- [ ] **Step 4: 改写登出路由**

```typescript
// app/api/auth/logout/route.ts
import { NextResponse } from 'next/server';
import { clearSessionCookie } from '@/lib/auth';

export async function POST() {
  await clearSessionCookie();
  return NextResponse.json({ success: true });
}
```

- [ ] **Step 5: 测试认证流程**

启动 dev server，测试注册 → 登录 → 获取用户 → 登出。

---

## Task 5: 改写 Ideas API 路由

**Files:**
- `app/api/ideas/route.ts`
- `app/api/ideas/[id]/route.ts`

- [ ] **Step 1: 改写 `POST /api/ideas`**

```typescript
// app/api/ideas/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';

const FREE_MONTHLY_LIMIT = 3;

export async function POST(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: { content?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: '请求格式错误' }, { status: 400 });
  }

  const content = body.content;
  if (!content || typeof content !== 'string' || content.trim().length < 10) {
    return NextResponse.json({ error: '描述太短了' }, { status: 400 });
  }

  // Check quota
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Reset quota if new month
  const now = new Date();
  const resetAt = new Date(user.monthResetAt);
  const isNewMonth = now.getFullYear() > resetAt.getFullYear() || now.getMonth() > resetAt.getMonth();

  if (isNewMonth) {
    await prisma.user.update({
      where: { id: userId },
      data: { analysesThisMonth: 0, monthResetAt: now },
    });
  }

  const used = isNewMonth ? 0 : user.analysesThisMonth;
  const limit = user.plan === 'pro' ? Infinity : FREE_MONTHLY_LIMIT;

  if (used >= limit) {
    return NextResponse.json(
      {
        error: 'quota_exceeded',
        message: `本月免费分析额度已用完（${used}/${limit}）`,
        used,
        limit,
      },
      { status: 402 }
    );
  }

  // Increment quota and create idea
  const idea = await prisma.idea.create({
    data: {
      userId,
      content: content.trim(),
      status: 'generating',
    },
  });

  await prisma.user.update({
    where: { id: userId },
    data: { analysesThisMonth: used + 1 },
  });

  return NextResponse.json({ id: idea.id, quota: { used: used + 1, limit } });
}
```

- [ ] **Step 2: 改写 `GET /api/ideas`**

```typescript
export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const ideas = await prisma.idea.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: { documents: true },
  });

  // Shape documents as Record for client compatibility
  const shaped = ideas.map(idea => ({
    ...idea,
    documents: Object.fromEntries(
      idea.documents.map(d => [d.docType, { docType: d.docType, content: d.content, status: d.status }])
    ),
    createdAt: idea.createdAt.toISOString(),
  }));

  return NextResponse.json(shaped);
}
```

- [ ] **Step 3: 改写 `GET /api/ideas/[id]`**

```typescript
// app/api/ideas/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const idea = await prisma.idea.findFirst({
    where: { id, userId },
    include: { documents: true },
  });

  if (!idea) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const shaped = {
    ...idea,
    documents: Object.fromEntries(
      idea.documents.map(d => [d.docType, { docType: d.docType, content: d.content, status: d.status }])
    ),
    createdAt: idea.createdAt.toISOString(),
  };

  return NextResponse.json(shaped);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: { title?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: '请求格式错误' }, { status: 400 });
  }

  const idea = await prisma.idea.updateMany({
    where: { id, userId },
    data: { title: body.title },
  });

  if (idea.count === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ success: true });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await prisma.idea.deleteMany({ where: { id, userId } });
  return NextResponse.json({ success: true });
}
```

---

## Task 6: 改写流式分析端点

**Files:** `app/api/analyze/stream/route.ts`

- [ ] **Step 1: 改写为 Prisma**

核心变化：
- `getCurrentUser()` → `getSessionUserId()` + `prisma.user.findUnique()`
- `getIdea()` → `prisma.idea.findFirst()`
- `idea.documents[docType] = ...` → `prisma.document.upsert()`
- `saveIdea()` → 不再需要，每次 upsert 单个 document

```typescript
// app/api/analyze/stream/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';
import { DOC_PROMPTS, SYSTEM_PROMPT } from '@/lib/deepseek/prompts';

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';

function extractDelta(data: string) {
  try {
    return JSON.parse(data).choices?.[0]?.delta?.content || '';
  } catch {
    return '';
  }
}

export async function POST(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) return new Response('Unauthorized', { status: 401 });

  const { ideaId, docType } = await request.json();
  if (!ideaId || !docType) return new Response('Bad Request', { status: 400 });

  const idea = await prisma.idea.findFirst({ where: { id: ideaId, userId } });
  if (!idea) return new Response('Not found', { status: 404 });

  const prompt = DOC_PROMPTS[docType];
  if (!prompt) return new Response('Unknown doc type', { status: 400 });

  // Set document to generating
  await prisma.document.upsert({
    where: { ideaId_docType: { ideaId, docType } },
    update: { status: 'generating', content: null, errorMsg: null },
    create: { ideaId, docType, status: 'generating' },
  });

  const encoder = new TextEncoder();
  let clientDisconnected = false;

  const stream = new ReadableStream({
    async start(controller) {
      let fullContent = '';
      let sseBuffer = '';

      function safeEnqueue(data: string) {
        if (clientDisconnected) return;
        try {
          controller.enqueue(encoder.encode(data));
        } catch {
          clientDisconnected = true;
        }
      }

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
              { role: 'user', content: `${prompt}\n\nProduct idea:\n${idea.content.slice(0, 2000)}` },
            ],
            stream: true,
            max_tokens: 3000,
          }),
        });

        if (!deepseekRes.ok) {
          const errBody = await deepseekRes.text().catch(() => '');
          throw new Error(`DeepSeek ${deepseekRes.status}: ${errBody.slice(0, 120)}`);
        }

        const reader = deepseekRes.body?.getReader();
        if (!reader) throw new Error('DeepSeek response body is empty');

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
            if (!delta) continue;
            fullContent += delta;
            safeEnqueue(`data: ${JSON.stringify({ delta })}\n\n`);
          }

          if (done) break;
        }

        // Save final content
        await prisma.document.update({
          where: { ideaId_docType: { ideaId, docType } },
          data: { content: fullContent, status: 'done' },
        });

        // Check if all docs done
        const allDocs = await prisma.document.findMany({
          where: { ideaId },
          select: { status: true },
        });
        const allDone = allDocs.length > 0 && allDocs.every(d => d.status === 'done');
        if (allDone) {
          await prisma.idea.update({
            where: { id: ideaId },
            data: { status: 'complete' },
          });
        }

        safeEnqueue('data: [DONE]\n\n');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';

        if (clientDisconnected) {
          if (fullContent) {
            await prisma.document.update({
              where: { ideaId_docType: { ideaId, docType } },
              data: { content: fullContent, status: 'done' },
            });
          }
        } else {
          console.error(`[stream] ${docType} error:`, msg);
          await prisma.document.update({
            where: { ideaId_docType: { ideaId, docType } },
            data: { status: 'error', errorMsg: msg },
          });
          safeEnqueue(`data: ${JSON.stringify({ error: msg })}\n\n`);
        }
      } finally {
        try { controller.close(); } catch {}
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

- [ ] **Step 2: 添加内容长度保护**

`idea.content.slice(0, 2000)` 已在上面的代码中添加。防止用户提交超长内容导致 DeepSeek 成本失控。

---

## Task 7: 改写迁移端点

**Files:** `app/api/ideas/migrate/route.ts`

- [ ] **Step 1: 改写为 Prisma**

```typescript
// app/api/ideas/migrate/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth';

export async function POST(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { content, documents } = await request.json();

  if (!content || typeof content !== 'string' || content.trim().length < 10) {
    return NextResponse.json({ error: 'Invalid content' }, { status: 400 });
  }

  if (!documents || typeof documents !== 'object') {
    return NextResponse.json({ error: 'Invalid documents' }, { status: 400 });
  }

  const idea = await prisma.idea.create({
    data: {
      userId,
      content: content.trim(),
      status: 'complete',
      documents: {
        create: Object.entries(documents)
          .filter(([, doc]) => doc && typeof doc === 'object' && 'content' in (doc as object))
          .map(([docType, doc]) => ({
            docType,
            content: (doc as { content: string }).content,
            status: 'done',
          })),
      },
    },
  });

  return NextResponse.json({ id: idea.id });
}
```

---

## Task 8: 清理 Supabase 相关代码

**Files:** Multiple

- [ ] **Step 1: 删除 Supabase 客户端文件**

```bash
rm lib/supabase/client.ts
rm lib/supabase/server.ts
rm lib/supabase/admin.ts
rmdir lib/supabase
```

- [ ] **Step 2: 删除 Supabase schema**

```bash
rm supabase/schema.sql
rmdir supabase
```

- [ ] **Step 3: 删除旧的 storage.ts**

```bash
rm lib/server/storage.ts
rmdir lib/server
```

- [ ] **Step 4: 删除 Stripe API 路由**

```bash
rm -rf app/api/stripe
```

- [ ] **Step 5: 删除旧的 quota.ts（已内联到 ideas 路由）**

```bash
rm lib/utils/quota.ts
```

- [ ] **Step 6: 删除 .dev-data 目录**

```bash
rm -rf .dev-data
```

- [ ] **Step 7: 清理 types/database.ts**

这个文件定义了 Supabase 类型，不再需要。删除它：
```bash
rm types/database.ts
```

如果其他文件引用了里面的类型，需要检查并更新。

- [ ] **Step 8: 添加 `.dev-data/` 到 `.gitignore`**

```
.dev-data/
```

---

## Task 9: 更新 proxy.ts 中间件

**Files:** `proxy.ts`

当前中间件用 Supabase SSR 客户端检查认证，需要改为检查 JWT cookie。

- [ ] **Step 1: 改写中间件**

```typescript
// proxy.ts
import { NextResponse, type NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';

const PROTECTED = ['/library'];
const JWT_SECRET = process.env.JWT_SECRET;
const COOKIE_NAME = 'ideacraft_session';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED.some((p) => pathname.startsWith(p));
  if (!isProtected) return NextResponse.next({ request });

  if (!JWT_SECRET) {
    return NextResponse.next({ request });
  }

  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/login';
    redirectUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(redirectUrl);
  }

  try {
    jwt.verify(token, JWT_SECRET);
  } catch {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/login';
    redirectUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(redirectUrl);
  }

  return NextResponse.next({ request });
}

export const config = {
  matcher: ['/((?!_next/|favicon.ico|api).*)'],
};
```

---

## Task 10: 清理前端引用

**Files:** Various frontend files

- [ ] **Step 1: 更新 Nav 组件**

如果 Nav 引用了 `lib/supabase/client.ts`，改为直接 `fetch('/api/auth/user')`（大部分应该已经是这样了）。

检查：`grep -r "supabase" --include="*.tsx" --include="*.ts" components/ app/`

如果有引用，改为 fetch 调用。

- [ ] **Step 2: 删除 Nav 中的"升级 Pro"链接**

既然免费上线，去掉 Pro 相关的 UI 元素。

- [ ] **Step 3: 更新定价页**

`app/(app)/pricing/page.tsx` 改为显示"所有功能免费体验中"或重定向。

---

## Task 11: 构建验证 + 冒烟测试

- [ ] **Step 1: 运行类型检查**

```bash
npm run typecheck
```

Expected: no errors.

- [ ] **Step 2: 运行生产构建**

```bash
npm run build
```

Expected: build succeeds.

- [ ] **Step 3: 启动 dev server 冒烟测试**

```bash
npm run dev
```

测试流程：
1. 落地页加载正常
2. 注册新用户 → 成功，跳转到首页
3. 用该用户登录 → 成功
4. 提交产品想法 → 进入工作区，5 份文档流式生成
5. 打开想法库 → 刚才的想法出现
6. 匿名流程：无痕窗口提交想法 → 匿名工作区正常
7. 登出 → 回到首页

- [ ] **Step 4: 确认无残留 Supabase 引用**

```bash
grep -r "supabase" --include="*.ts" --include="*.tsx" --include="*.json" . | grep -v node_modules | grep -v .next
```

Expected: only `package-lock.json` entries (transitive deps).

---

## 执行顺序

1. **Task 1** — 安装依赖、初始化 Prisma
2. **Task 2** — 定义 schema、创建数据库
3. **Task 3** — 数据库客户端 + 认证工具
4. **Task 4** — 认证 API（登录/注册/登出/用户）
5. **Task 5** — Ideas API
6. **Task 6** — 流式分析端点
7. **Task 7** — 迁移端点
8. **Task 8** — 清理旧代码
9. **Task 9** — 更新中间件
10. **Task 10** — 清理前端
11. **Task 11** — 验证

Task 4+5+6+7 可以由同一个子代理依次完成。Task 8+9+10 是清理工作，可以一起做。
