# Checklist

Legend: [x] done and verified · [ ] not done · (note) caveats

## Phase 1: Scaffold, tokens, styleguide, landing, app shell
- [x] Next.js 16.5 App Router, TypeScript strict (+ `noUncheckedIndexedAccess`), pnpm
- [x] Tailwind v4 tokens: palette, dark surfaces, radius 22px, warm shadow, motion easing, reduced-motion override
- [x] Fonts: Cormorant Garamond (display), DM Sans (UI), Caveat (accents) via `next/font`
- [x] shadcn/ui initialised and restyled; dark mode via next-themes
- [x] `config/product.ts` (edition size 8, drop 19:00 IST, note 140, limits, photo/interest rules, cities, intentions)
- [x] `messages/en.json` + typed `t()`; all UI copy goes through it
- [x] Components in `components/ui`: Button, Input/Textarea, Chip/ToggleChip, PromptCard, PhotoCarousel,
      EditionCard, ActionBar, PostcardComposer, MatchPostcard, ChatBubble, PollBubble, ReplyChips,
      ConversationRow, BottomNav, SideNav, Sheet, Toast, Skeleton, EmptyState (+ LikeTarget)
- [x] `/styleguide` shows every component with interactive demos (demo actions only show a toast)
- [x] `/` landing: tagline, three ideas, SEO metadata, generated OG image, robots.txt, sitemap.xml, icon
- [x] App shell `(app)`: SideNav ≥1024px, BottomNav below, skip link, honest "opens in Phase N" pages
- [x] `/auth` placeholder that says sign-in isn't live
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm build` pass
- [x] Checked by hand in a browser at 390px and 1280px, light and dark: no console errors; postcard composer opens, counts and submits

Not done in Phase 1, on purpose:
- (note) ~~No auth gating~~ fixed in Phase 2
- (note) Framer Motion not installed yet (Phase 4)
- (note) No automated tests yet; component a11y only checked by hand (Lighthouse/axe pass in Phase 7)

## Phase 2: Auth, onboarding, photos, profile editor, preview
Built, and checked as far as possible **without a Supabase project** (none was available: no
Docker, no credentials). Items marked (unverified) have been type-checked and built, but have not
run against a real database or auth server.

- [x] Supabase clients (`lib/supabase/{server,client,middleware}.ts`), `lib/auth.ts` current-user helper
- [x] `proxy.ts`: refreshes the session; signed out → `/auth?next=…`; not onboarded → `/onboarding`;
      onboarded users skip `/onboarding`. Verified in a browser: `/me` and `/onboarding/*` redirect to
      `/auth` with `next` preserved
- [x] Migration `20261203100000_profiles_onboarding.sql`: enums, profiles (18+ CHECK), preferences,
      photos (one-primary partial index, 6 max, path must be under own folder), interests + prompts
      catalogues (seeded), join tables, `reorder_photos`, `complete_onboarding`, RLS on every table,
      column grants, private `photos` bucket with owner-only storage policies (unverified: not applied
      to a database yet)
- [x] pgTAP `supabase/tests/profiles.test.sql`: signup creates profile, minor rejected, owner-only
      reads, no self-verify, foreign photo path rejected, onboarding can't complete early (unverified:
      not run, needs `pnpm db:start`)
- [x] `types/database.ts` hand-written in generator shape (regenerate with `pnpm db:types`)
- [x] `/auth`: email → 6-digit code → session; Google via OAuth + `/auth/callback`. Verified in a
      browser: "not configured" state without env; with a placeholder env, Zod error for a bad email,
      friendly error when Supabase is unreachable, typed email kept. (Unverified: real OTP email and
      Google round trip)
- [x] `/onboarding`: six static routes + `/onboarding/preview`, progress bar, back links, resumes at
      the first incomplete step, skipping ahead is redirected back, 18+ checked in Zod (IST) + Postgres
      (unverified: needs a signed-in session)
- [x] Photos: browser resize to 1600px → WebP ≤4 MB (EXIF/GPS stripped), jpg/png/webp only, direct
      upload to private bucket, register via Server Action (orphan cleanup on failure), reorder /
      make main / remove with keyboard-accessible buttons, published profiles keep ≥3 (unverified)
- [x] `/me`: the profile rendered as an EditionCard, per-section edit sheets reusing the onboarding
      forms, visibility toggle (visible / paused), sign out; `/me/preview` read-only preview (unverified)
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm build` pass

To verify Phase 2 end to end, connect a Supabase project (README → Setup) and walk through: sign up
by email code, all six steps, upload/reorder/delete photos, publish, edit on `/me`, pause.

## Phase 3: Database
- [ ] Migrations, RLS on every table, triggers, RPCs, pgTAP tests, seed (20 `is_seed` profiles)

## Phase 4: Discover, postcards, likes, matching
- [ ] Editions via `get_edition`, swipe + buttons, undo, PostcardComposer wired, `/likes`, match overlay

## Phase 5: Chat
- [ ] Realtime messages, images, replies, reactions, polls, typing/presence, read receipts

## Phase 6: Safety
- [ ] Block/report/unmatch, `/admin` moderation, data export, account deletion

## Phase 7: Polish and deploy
- [ ] Skeletons, empty states, error boundaries, Lighthouse mobile ≥90, 3G test, deploy
