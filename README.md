# Datcha

> More than just a match.

An 18+ dating app for urban Indian adults that feels like a magazine, not a slot machine:
**Daily Editions** (a small batch of profiles each evening), **Postcard likes** (like a specific
photo or answer, with one line) and **chats that start themselves** (an icebreaker poll plus
suggested replies).

Stack: Next.js 16 (App Router, Cache Components), TypeScript strict, Tailwind CSS v4 + shadcn/ui
(Radix), Zod, Supabase (from Phase 2). See [DECISIONS.md](DECISIONS.md) and [CHECKLIST.md](CHECKLIST.md).

## Setup

Requires Node 20+ and pnpm 10.

```bash
pnpm install
cp .env.example .env.local
pnpm dev            # http://localhost:3000, styleguide at /styleguide
```

Checks (run at the end of every phase):

```bash
pnpm typecheck
pnpm lint
pnpm build
```

## Environment variables

| Variable | Needed from | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Phase 1 | Canonical URL for metadata/OG/sitemap. Defaults to localhost, or the Vercel production URL. |
| `NEXT_PUBLIC_SUPABASE_URL` | Phase 2 | Not used yet. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Phase 2 | Not used yet. |
| `SUPABASE_SERVICE_ROLE_KEY` | Phase 3 | Server-only. Not used yet. |

## Where things live

- `app/(public)` landing + `/styleguide`, `app/(auth)` sign-in, `app/(app)` the signed-in shell
- `components/ui` design-system components (all shown on `/styleguide`)
- `config/product.ts` business rules (edition size, drop time, note length, limits)
- `messages/en.json` every UI string, read through `t()` from `lib/i18n.ts`
- `features/*` per-feature actions, queries and Zod schemas

## Status

Phase 1 of 7 is done. There is **no backend yet**: sign-in, profiles, editions, likes and chat aren't
live. App pages show an honest "opens in Phase N" state rather than fake data.
