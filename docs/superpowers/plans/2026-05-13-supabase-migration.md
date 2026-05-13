# Supabase Migration + Free Launch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate all API routes from file-based storage (`lib/server/storage.ts`) to Supabase, unify auth to Supabase Auth, remove Stripe/payment, and prepare for free-tier launch on Tencent Cloud.

**Architecture:** Replace the custom cookie-based auth system and JSON-file storage with Supabase Auth + Supabase PostgreSQL. Keep the same API surface so client components don't need changes. The Supabase schema, types, clients, and quota logic already exist — this is a wiring exercise, not a ground-up rebuild.

**Tech Stack:** Next.js 16, Supabase (Auth + Postgres + RLS), DeepSeek API, Zustand

---

## Current State

**What already exists in Supabase:**
- `lib/supabase/client.ts` — browser client (`createBrowserClient`)
- `lib/supabase/server.ts` — server client (`createServerClient` with cookies)
- `lib/supabase/admin.ts` — admin client (service role, bypasses RLS)
- `supabase/schema.sql` — 4 tables: `profiles`, `ideas`, `documents`, `stripe_subscriptions`
- `types/database.ts` — TypeScript types for all tables
- `lib/utils/quota.ts` — `checkAndIncrementQuota()` using admin client

**What needs migration (file-based → Supabase):**
- Auth: login/signup/logout/user API routes use `storage.ts` cookie sessions
- Ideas CRUD: `/api/ideas`, `/api/ideas/[id]` use `storage.ts` file I/O
- Streaming: `/api/analyze/stream`, `/api/ideas/migrate` use `storage.ts`
- Middleware: `proxy.ts` only protects `/library`

**Schema change needed:** `documents.doc_type` CHECK constraint only allows `insight/business/tech/finance`, needs `overview`.

---

## File Structure

### Files to modify
| File | Change |
|------|--------|
| `supabase/schema.sql` | Add `overview` to doc_type CHECK |
| `app/(auth)/login/page.tsx` | Use Supabase Auth directly |
| `app/(auth)/signup/page.tsx` | Use Supabase Auth directly |
| `app/api/auth/login/route.ts` | Rewrite to use Supabase Auth |
| `app/api/auth/signup/route.ts` | Rewrite to use Supabase Auth |
| `app/api/auth/logout/route.ts` | Rewrite to use Supabase Auth |
| `app/api/auth/user/route.ts` | Rewrite to query Supabase profile |
| `app/api/ideas/route.ts` | Rewrite CRUD to use Supabase tables |
| `app/api/ideas/[id]/route.ts` | Rewrite to use Supabase tables |
| `app/api/analyze/stream/route.ts` | Rewrite to use Supabase tables |
| `app/api/ideas/migrate/route.ts` | Rewrite to use Supabase tables |
| `app/page.tsx` | Update auth check to use Supabase |
| `proxy.ts` | Add `/workspace` to protected routes |
| `components/Nav.tsx` | Update auth check to use Supabase |
| `components/workspace/WorkspaceLayout.tsx` | Update auth check |

### Files to delete
| File | Reason |
|------|--------|
| `lib/server/storage.ts` | Replaced by Supabase |
| `app/api/stripe/checkout/route.ts` | No payment for now |
| `app/api/stripe/portal/route.ts` | No payment for now |
| `app/api/stripe/webhook/route.ts` | No payment for now |

### Files to create
| File | Purpose |
|------|---------|
| `lib/supabase/queries.ts` | Centralized Supabase query helpers for ideas + documents |

---

## Task 1: Update database schema

**Files:** `supabase/schema.sql`

The `documents` table has `CHECK (doc_type IN ('insight', 'business', 'tech', 'finance'))`. We need to add `'overview'`.

- [ ] **Step 1: Update the doc_type CHECK constraint**

In `supabase/schema.sql`, change line 85:
```sql
-- Before:
doc_type text NOT NULL CHECK (doc_type IN ('insight', 'business', 'tech', 'finance')),

-- After:
doc_type text NOT NULL CHECK (doc_type IN ('overview', 'insight', 'business', 'tech', 'finance')),
```

- [ ] **Step 2: Also remove the `stripe_subscriptions` table from schema**

Remove lines 129-149 (the entire `stripe_subscriptions` table and its policies/triggers). Also remove `stripe_customer_id` from the `profiles` table (line 12). Keep the `plan` field — it will always be `'free'` for now.

- [ ] **Step 3: Document the migration SQL**

Add a comment block at the top of `schema.sql` with the ALTER statements needed for existing databases:
```sql
-- Migration: add 'overview' to doc_type
-- ALTER TABLE public.documents DROP CONSTRAINT documents_doc_type_check;
-- ALTER TABLE public.documents ADD CONSTRAINT documents_doc_type_check
--   CHECK (doc_type IN ('overview', 'insight', 'business', 'tech', 'finance'));
```

- [ ] **Step 4: Run the ALTER on the live Supabase database**

Execute the migration SQL in the Supabase SQL editor to update the existing database.

---

## Task 2: Create Supabase query helpers

**Files:** Create `lib/supabase/queries.ts`

Centralize all idea/document CRUD into one file so API routes stay thin. Use the admin client (service role) for server-side operations.

- [ ] **Step 1: Create the query helper file**

```typescript
import { createAdminClient } from '@/lib/supabase/admin';

// ── Ideas ─────────────────────────────────────────────────────────────────

export async function createIdea(userId: string, content: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('ideas')
    .insert({ user_id: userId, content: content.trim(), status: 'generating' })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getIdeas(userId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('ideas')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function getIdea(userId: string, ideaId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('ideas')
    .select('*, documents(*)')
    .eq('id', ideaId)
    .eq('user_id', userId)
    .single();
  if (error) return null;
  return data;
}

export async function updateIdeaStatus(
  userId: string,
  ideaId: string,
  patch: { title?: string; status?: string }
) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('ideas')
    .update(patch)
    .eq('id', ideaId)
    .eq('user_id', userId)
    .select()
    .single();
  if (error) return null;
  return data;
}

export async function deleteIdea(userId: string, ideaId: string) {
  const admin = createAdminClient();
  await admin.from('ideas').delete().eq('id', ideaId).eq('user_id', userId);
}

// ── Documents ──────────────────────────────────────────────────────────────

export async function createDocument(
  ideaId: string,
  docType: string,
  status: string = 'pending'
) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('documents')
    .upsert(
      { idea_id: ideaId, doc_type: docType, status },
      { onConflict: 'idea_id,doc_type' }
    )
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateDocument(
  ideaId: string,
  docType: string,
  patch: { content?: string; status?: string; error_msg?: string }
) {
  const admin = createAdminClient();
  await admin
    .from('documents')
    .update(patch)
    .eq('idea_id', ideaId)
    .eq('doc_type', docType);
}

export async function getDocuments(ideaId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('documents')
    .select('*')
    .eq('idea_id', ideaId);
  if (error) throw error;
  return data;
}

// ── Profile ────────────────────────────────────────────────────────────────

export async function getProfile(userId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  if (error) return null;
  return data;
}
```

- [ ] **Step 2: Verify the file compiles**

Run: `npx tsc --noEmit lib/supabase/queries.ts` (or just `npm run build`)

---

## Task 3: Migrate auth — login page

**Files:** `app/(auth)/login/page.tsx`, `app/api/auth/login/route.ts`

- [ ] **Step 1: Rewrite login page to use Supabase Auth directly**

Replace the `fetch('/api/auth/login')` call with Supabase client auth:

```typescript
// app/(auth)/login/page.tsx - LoginForm function
'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createBrowserClient } from '@supabase/ssr';

function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const raw = searchParams.get('next') || '/';
  const next = raw.startsWith('/') && !raw.startsWith('//') ? raw : '/';

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError(authError.message === 'Invalid login credentials'
        ? '邮箱或密码错误'
        : authError.message);
      setLoading(false);
      return;
    }

    router.push(next);
    router.refresh();
  }

  // ... rest of JSX stays the same, just the handleSubmit changes
```

- [ ] **Step 2: Delete the login API route**

Delete `app/api/auth/login/route.ts` — no longer needed since we call Supabase Auth directly.

- [ ] **Step 3: Test the login flow**

Run dev server, try logging in with an existing Supabase Auth user.

---

## Task 4: Migrate auth — signup page

**Files:** `app/(auth)/signup/page.tsx`, `app/api/auth/signup/route.ts`

- [ ] **Step 1: Rewrite signup page to use Supabase Auth directly**

```typescript
// app/(auth)/signup/page.tsx - SignupForm function
'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createBrowserClient } from '@supabase/ssr';

function SignupForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const raw = searchParams.get('next') || '/';
  const next = raw.startsWith('/') && !raw.startsWith('//') ? raw : '/';

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) {
      if (authError.message.includes('already registered')) {
        setError('该邮箱已注册');
      } else {
        setError(authError.message);
      }
      setLoading(false);
      return;
    }

    router.push(next);
    router.refresh();
  }

  // ... rest of JSX stays the same, just the handleSubmit changes
```

Note: Supabase Auth handles password hashing (bcrypt), email uniqueness, and profile creation (via the `handle_new_user` trigger). No custom logic needed.

- [ ] **Step 2: Delete the signup API route**

Delete `app/api/auth/signup/route.ts`.

---

## Task 5: Migrate auth — user endpoint and logout

**Files:** `app/api/auth/user/route.ts`, `app/api/auth/logout/route.ts`

- [ ] **Step 1: Rewrite `/api/auth/user` to use Supabase**

```typescript
// app/api/auth/user/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ user: null });
  }

  // Get profile for plan info
  const { data: profile } = await supabase
    .from('profiles')
    .select('plan')
    .eq('id', user.id)
    .single();

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      subscription: profile?.plan ?? 'free',
    },
  });
}
```

- [ ] **Step 2: Rewrite `/api/auth/logout` to use Supabase**

```typescript
// app/api/auth/logout/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.json({ success: true });
}
```

- [ ] **Step 3: Test auth flow end-to-end**

Signup → Login → check `/api/auth/user` → Logout. All should work with Supabase Auth.

---

## Task 6: Migrate ideas API

**Files:** `app/api/ideas/route.ts`, `app/api/ideas/[id]/route.ts`

- [ ] **Step 1: Rewrite `POST /api/ideas` to use Supabase**

```typescript
// app/api/ideas/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkAndIncrementQuota } from '@/lib/utils/quota';
import { createIdea } from '@/lib/supabase/queries';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: { content?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const content = body.content;
  if (!content || typeof content !== 'string' || content.trim().length < 10) {
    return NextResponse.json({ error: '描述太短了' }, { status: 400 });
  }

  const quota = await checkAndIncrementQuota(user.id);
  if (!quota.allowed) {
    return NextResponse.json(
      {
        error: 'quota_exceeded',
        message: `本月免费分析额度已用完（${quota.used}/${quota.limit}）`,
        used: quota.used,
        limit: quota.limit,
      },
      { status: 402 }
    );
  }

  const idea = await createIdea(user.id, content.trim());
  return NextResponse.json({ id: idea.id, quota: { used: quota.used, limit: quota.limit } });
}
```

- [ ] **Step 2: Rewrite `GET /api/ideas` to use Supabase**

```typescript
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const admin = createAdminClient();
  const { data: ideas, error } = await admin
    .from('ideas')
    .select('*, documents(*)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: 'Failed to fetch' }, { status: 500 });

  // Transform to match current client shape (documents as Record)
  const shaped = ideas.map(idea => ({
    ...idea,
    documents: Object.fromEntries(
      (idea.documents || []).map((d: { doc_type: string } & Record<string, unknown>) => [
        d.doc_type,
        { docType: d.doc_type, content: d.content, status: d.status },
      ])
    ),
  }));

  return NextResponse.json(shaped);
}
```

- [ ] **Step 3: Rewrite `GET /api/ideas/[id]` to use Supabase**

```typescript
// app/api/ideas/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getIdea, updateIdeaStatus, deleteIdea } from '@/lib/supabase/queries';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const idea = await getIdea(user.id, id);
  if (!idea) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  // Shape documents as Record for client compatibility
  const docs = idea.documents || [];
  const shaped = {
    ...idea,
    documents: Object.fromEntries(
      docs.map((d: { doc_type: string } & Record<string, unknown>) => [
        d.doc_type,
        { docType: d.doc_type, content: d.content, status: d.status },
      ])
    ),
  };

  return NextResponse.json(shaped);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: { title?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const updated = await updateIdeaStatus(user.id, id, { title: body.title });
  if (!updated) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(updated);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await deleteIdea(user.id, id);
  return NextResponse.json({ success: true });
}
```

---

## Task 7: Migrate streaming endpoint

**Files:** `app/api/analyze/stream/route.ts`

- [ ] **Step 1: Rewrite to use Supabase instead of storage.ts**

Replace imports and data access:
- `getCurrentUser` → `supabase.auth.getUser()`
- `getIdea` → `getIdea` from `queries.ts`
- `saveIdea` → `updateDocument` from `queries.ts`
- `idea.documents[docType] = ...` → `updateDocument(ideaId, docType, { content, status })`
- Document status initialization → `createDocument(ideaId, docType, 'generating')`

Key changes:
```typescript
// Before:
import { getCurrentUser, getIdea, saveIdea } from '@/lib/server/storage';
// ...
const idea = getIdea(user.id, ideaId);
idea.documents[docType] = { docType, content: fullContent, status: 'done' };
saveIdea(idea);

// After:
import { createClient } from '@/lib/supabase/server';
import { getIdea, updateDocument, createDocument } from '@/lib/supabase/queries';
// ...
const supabase = await createClient();
const { data: { user } } = await supabase.auth.getUser();
if (!user) return new Response('Unauthorized', { status: 401 });

const idea = await getIdea(user.id, ideaId);
if (!idea) return new Response('Not found', { status: 404 });

await createDocument(ideaId, docType, 'generating');
// ... after streaming completes:
await updateDocument(ideaId, docType, { content: fullContent, status: 'done' });

// Check if all docs done:
const { data: docs } = await admin
  .from('documents')
  .select('status')
  .eq('idea_id', ideaId);
if (docs?.every(d => d.status === 'done')) {
  await admin.from('ideas').update({ status: 'complete' }).eq('id', ideaId);
}
```

- [ ] **Step 2: Add idea content length guard**

Before sending to DeepSeek, cap the idea content at 2000 chars:
```typescript
const ideaContent = idea.content.slice(0, 2000);
```

- [ ] **Step 3: Test streaming with a real idea**

Create an idea via the landing page, verify all 5 docs (overview + 4 reports) stream and save correctly.

---

## Task 8: Migrate anonymous and migrate endpoints

**Files:** `app/api/analyze/anonymous/route.ts`, `app/api/ideas/migrate/route.ts`

- [ ] **Step 1: Rewrite `/api/ideas/migrate` to use Supabase**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { content, documents } = await request.json();
  if (!content || typeof content !== 'string' || content.trim().length < 10) {
    return NextResponse.json({ error: 'Invalid content' }, { status: 400 });
  }

  const admin = createAdminClient();

  // Create idea
  const { data: idea, error: ideaError } = await admin
    .from('ideas')
    .insert({ user_id: user.id, content: content.trim(), status: 'complete' })
    .select()
    .single();
  if (ideaError) return NextResponse.json({ error: 'Failed' }, { status: 500 });

  // Create documents
  for (const [docType, doc] of Object.entries(documents)) {
    if (doc && typeof doc === 'object' && 'content' in doc) {
      await admin.from('documents').insert({
        idea_id: idea.id,
        doc_type: docType,
        content: (doc as { content: string }).content,
        status: 'done',
      });
    }
  }

  return NextResponse.json({ id: idea.id });
}
```

- [ ] **Step 2: Anonymous route stays as-is**

The anonymous route doesn't use `storage.ts` — it just calls DeepSeek directly. No changes needed.

---

## Task 9: Update proxy middleware

**Files:** `proxy.ts`

- [ ] **Step 1: Add `/workspace` to protected routes**

```typescript
const PROTECTED = ['/library', '/workspace'];
```

This ensures only logged-in users can access workspace pages (except anonymous ones which are handled client-side).

Wait — this would break anonymous workspace access. Anonymous workspaces use `anon_` prefixed IDs and sessionStorage. The middleware would redirect them to login before the page can check.

Better approach: don't protect `/workspace` in middleware. Instead, the API routes already check auth. The anonymous flow is entirely client-side (sessionStorage + `/api/analyze/anonymous`). So leave `/workspace` unprotected.

- [ ] **Step 2: Keep PROTECTED as-is (`['/library']`)**

No change needed. The API routes handle auth. The workspace page handles anonymous vs authenticated flow client-side.

---

## Task 10: Update landing page auth check

**Files:** `app/page.tsx`

- [ ] **Step 1: Update the auth check to use Supabase**

The landing page currently checks auth via `fetch('/api/auth/user')`. This still works since we're keeping the endpoint (just rewiring it to Supabase). No change needed to the landing page — the API route change in Task 5 handles it.

---

## Task 11: Remove Stripe and payment code

**Files:** Delete `app/api/stripe/` directory

- [ ] **Step 1: Delete Stripe API routes**

```bash
rm -rf app/api/stripe/checkout
rm -rf app/api/stripe/portal
rm -rf app/api/stripe/webhook
```

- [ ] **Step 2: Remove Stripe env vars from `.env.example`**

Remove `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`.

- [ ] **Step 3: Update Nav to remove "升级 Pro" link**

In `components/Nav.tsx`, remove or hide the Pro upgrade link since all features are free now.

- [ ] **Step 4: Update pricing page**

In `app/(app)/pricing/page.tsx`, either:
- Show "所有功能免费" message
- Or redirect to landing page
- Or keep the page but mark everything as "Free during Beta"

- [ ] **Step 5: Update quota to unlimited (or generous limit)**

In `lib/utils/quota.ts`, change `FREE_LIMIT` to a generous number (e.g., 10 or 999) for the free launch period. Or keep at 3 but document that it will be adjusted.

---

## Task 12: Delete file-based storage

**Files:** Delete `lib/server/storage.ts`

- [ ] **Step 1: Verify no remaining imports of storage.ts**

Run: `grep -r "from.*server/storage" --include="*.ts" --include="*.tsx" .`
Expected: no results.

- [ ] **Step 2: Delete the file**

```bash
rm lib/server/storage.ts
```

- [ ] **Step 3: Delete .dev-data directory**

```bash
rm -rf .dev-data
```

- [ ] **Step 4: Add `.dev-data/` to `.gitignore`**

```
.dev-data/
```

---

## Task 13: Build verification and smoke test

- [ ] **Step 1: Run production build**

```bash
npm run build
```

Expected: build succeeds with no errors.

- [ ] **Step 2: Start dev server and test core flows**

```bash
npm run dev
```

Test these flows:
1. Landing page loads
2. Signup with new email → redirected to home
3. Login with that email → redirected to home
4. Submit idea from landing page → workspace opens, docs stream
5. Check library page → idea appears
6. Anonymous flow: open incognito, submit idea → workspace opens with anonymous banner
7. Logout → redirected to home

- [ ] **Step 3: Verify no console errors**

Check browser console and server terminal for any errors during the flows above.

---

## Execution Order

The tasks should be executed in this order:

1. **Task 1** (schema) — database must be updated first
2. **Task 2** (query helpers) — needed by all API routes
3. **Task 3** (login) + **Task 4** (signup) — auth migration
4. **Task 5** (user/logout) — complete auth migration
5. **Task 6** (ideas API) — core CRUD
6. **Task 7** (streaming) — AI generation
7. **Task 8** (migrate) — anonymous migration
8. **Task 11** (remove Stripe) — cleanup
9. **Task 12** (delete storage) — cleanup
10. **Task 13** (verify) — final check

Tasks 3+4+5 can be done together (auth block). Task 11 can be done in parallel with 6+7.
