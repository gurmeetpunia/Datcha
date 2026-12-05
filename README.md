# Datcha

> More than just a match.

An 18+ dating app for urban Indian adults that feels like a magazine, not a slot machine:
**Daily Editions** (a small batch of profiles each evening), **Postcard likes** (like a specific
photo or answer, with one line) and **chats that start themselves** (an icebreaker poll plus
suggested replies).

Stack: Next.js 16 (App Router, Cache Components), TypeScript strict, Tailwind CSS v4 + shadcn/ui
(Radix), Zod, Supabase (Postgres, Auth, Storage, RLS). See [DECISIONS.md](DECISIONS.md) and
[CHECKLIST.md](CHECKLIST.md).

## Setup

Requires Node 20+ and pnpm 10. Pick **one** database option.

**A. Hosted Supabase project** (no Docker needed)

```bash
pnpm install
cp .env.example .env.local          # paste the project URL + anon key
pnpm exec supabase login
pnpm exec supabase link --project-ref <your-project-ref>
pnpm db:push                        # applies supabase/migrations (CLI v3 needs --remote)
pnpm db:types:remote                # regenerates types/database.ts
pnpm db:seed:remote                 # optional: 20 sample profiles (undo: db:seed:remove:remote)
pnpm db:seed:likes:remote           # optional, after onboarding: 3 sample likes for /likes
pnpm dev
```

Then, in the Supabase dashboard:
1. **Authentication → URL Configuration**: set Site URL to your app's URL and add
   `http://localhost:3000/**` plus your production URL + `/**` to Redirect URLs.
2. Optional: with custom SMTP set up, paste `supabase/templates/magic_link.html` into
   **Emails → Templates → Magic Link** (and **Confirm signup**) so the email carries a 6-digit code.
   Without SMTP, Supabase sends its default link email, which also works (open it in the same browser).
3. **Authentication → Sign In / Providers → Google**: add the client ID and secret of a Google Cloud
   OAuth "Web application" client whose redirect URI is `https://<project-ref>.supabase.co/auth/v1/callback`
   (while the consent screen is in Testing, add yourself as a test user).

**B. Local Supabase stack** (needs Docker Desktop)

```bash
pnpm install
pnpm db:start                       # prints the local URL + anon key for .env.local
cp .env.example .env.local
pnpm db:types && pnpm dev           # Studio at http://127.0.0.1:54323, emails at :54324
```

Checks (run at the end of every phase):

```bash
pnpm typecheck && pnpm lint && pnpm build
pnpm db:test                        # pgTAP on the local stack (needs Docker)
pnpm db:test:remote --yes           # the same tests on the hosted project, fully rolled back
```

## Environment variables

| Variable | Needed from | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Phase 1 | Canonical URL for metadata/OG/sitemap. Defaults to localhost, or the Vercel production URL. |
| `NEXT_PUBLIC_SUPABASE_URL` | Phase 2 | Required. Without it, `/auth` says sign-in isn't configured. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Phase 2 | Required. Safe for the browser; RLS protects the data. |
| `SUPABASE_SERVICE_ROLE_KEY` | Phase 3 | Server-only. Not used yet. |
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` / `_SECRET` | Phase 2 | Local stack only. Hosted projects set these in the dashboard. |

## Where things live

- `app/(public)` landing + `/styleguide`, `app/(auth)` sign-in, `app/(onboarding)` the 6 steps,
  `app/(app)` the signed-in shell
- `proxy.ts` refreshes the Supabase session and routes signed-out / not-onboarded users
- `lib/supabase/{server,client,middleware}.ts` Supabase clients; `lib/auth.ts` the current-user helper
- `supabase/migrations` schema, RLS and storage policies; `supabase/tests` pgTAP
- `components/ui` design-system components (all shown on `/styleguide`)
- `config/product.ts` business rules; `messages/en.json` every UI string
- `features/*` per-feature actions, queries, Zod schemas and components

## Status

All 7 phases are built and checked against a hosted Supabase project; deploying is a few dashboard
steps in DEPLOY.md. Phase 7 added error and 404 pages, accessibility and performance fixes
(Lighthouse mobile 91–92, axe clean), security headers and the Vercel config. Phase 6 added block,
report, unmatch, data export, account deletion and `/admin` moderation. To make someone an admin,
run `insert into private.admins (user_id) values ('<their user id>');` in the Supabase SQL editor.

Earlier phases: Phase 2: sign-in (email
code or link, Google), onboarding, photos, publishing and the profile editor. Phase 3: the database
behind everything else (editions, likes, matching, chat, blocking, reports, rate limits, account
deletion), with 40 passing pgTAP tests and 20 sample profiles. Discover, Likes, Matches and Chat
are wired to it in Phases 4–5. See CHECKLIST.md. `types/database.ts` is generated.
