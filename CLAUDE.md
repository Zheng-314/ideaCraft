# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

IdeaCraft — AI-powered product idea analysis platform (Chinese-language SaaS). Users submit a product idea; the system generates 4 structured analysis documents (insight, business, tech, finance) via streaming AI.

## Commands

```bash
# Development
npm run dev

# Production build
npm run build
npm start
```

No test suite exists in this codebase.

## Architecture

The project lives in `idealens-next/` and uses Next.js App Router with two route groups:
- `(app)/` — protected routes (`/workspace/[id]`, `/library`)
- `(auth)/` — public auth routes (`/login`, `/signup`)

Route protection is handled in `proxy.ts` (middleware), which checks Supabase session cookies and redirects unauthenticated users to `/login?next=<path>`.

### Data flow for idea analysis

1. User submits idea on landing page (`app/page.tsx`) → `POST /api/ideas` creates an idea record, then `POST /api/analyze/stream` starts generation
2. The stream endpoint calls `lib/deepseek/client.ts` which sends SSE deltas back to the client
3. The workspace (`app/(app)/workspace/[id]/`) receives deltas via `useDocStream.ts` and writes them into the Zustand store (`store/workspace.ts`, persisted to localStorage as `ideacraft-workspace`)
4. `WorkspaceLayout.tsx` renders a two-panel UI: `DocList.tsx` (sidebar with 8 doc statuses) + `ContentViewer.tsx` (active doc content)

### Storage duality

There are **two storage layers** — be careful not to confuse them:
- `lib/server/storage.ts` — in-memory server-side store used in development (not persistent across restarts)
- `lib/supabase/` — production Supabase clients (`client.ts` browser, `server.ts` server, `admin.ts` admin)

The API routes currently use the in-memory store. Migrating to Supabase requires wiring the API routes to `lib/supabase/server.ts`.

### Document types

Four fixed doc types drive the entire analysis pipeline: `insight`, `business`, `tech`, `finance`. The authoritative source is `lib/schemas/docs.ts` (`DOC_SCHEMA`). Prompts live in `lib/deepseek/prompts.ts`; the Zustand store and all UI components key off these exact strings. Adding a new doc type requires updating `DOC_SCHEMA`, `DOC_PROMPTS`, `initialDocStates`, and the `documents.doc_type` CHECK constraint in `supabase/schema.sql`.

### Entitlements & quota

`lib/utils/entitlements.ts` and `lib/utils/quota.ts` gate features by plan (`free` | `pro`). Stripe checkout/portal/webhook routes live under `app/api/stripe/`. The `Profile` type in `types/database.ts` tracks `analyses_this_month` and `month_reset_at`.

### Key environment variables

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
DEEPSEEK_API_KEY
STRIPE_SECRET_KEY
STRIPE_PUBLISHABLE_KEY
STRIPE_WEBHOOK_SECRET
```

## Important constraints

- **Next.js 16 / React 19** — APIs differ from training data. Read `node_modules/next/dist/docs/` before writing Next.js-specific code.
- **Tailwind CSS v4** — configuration is in `postcss.config.mjs`, not `tailwind.config.js`. CSS variables for design tokens are defined in `app/globals.css`.
- The DeepSeek client caps responses at **3000 tokens per document** (see `app/api/analyze/stream/route.ts`). Prompts target ~600-900 Chinese characters and must stay within that budget.
- Public report sharing uses a `share_token` on the `Idea` record; the public route is `app/report/[id]/`.

## Skill routing

When the user's request matches an available skill, invoke it via the Skill tool. When in doubt, invoke the skill.

Key routing rules:
- Product ideas/brainstorming → invoke /office-hours
- Strategy/scope → invoke /plan-ceo-review
- Architecture → invoke /plan-eng-review
- Design system/plan review → invoke /design-consultation or /plan-design-review
- Full review pipeline → invoke /autoplan
- Bugs/errors → invoke /investigate
- QA/testing site behavior → invoke /qa or /qa-only
- Code review/diff check → invoke /review
- Visual polish → invoke /design-review
- Ship/deploy/PR → invoke /ship or /land-and-deploy
- Save progress → invoke /context-save
- Resume context → invoke /context-restore
