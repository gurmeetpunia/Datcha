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
- (note) No Supabase, no auth gating; `(app)` routes are publicly reachable until Phase 2
- (note) Framer Motion not installed yet (Phase 4)
- (note) No automated tests yet; component a11y only checked by hand (Lighthouse/axe pass in Phase 7)

## Phase 2: Auth, onboarding, photos, profile editor, preview
- [ ] Supabase clients (`lib/supabase/{server,client,middleware}.ts`) and auth gating (Next 16 `proxy.ts`)
- [ ] `/auth` email OTP + Google
- [ ] `/onboarding` six resumable steps, server-side 18+ check
- [ ] Photo upload: client compression, 4 MB, jpg/png/webp, reorder, primary
- [ ] `/me` editor + preview mode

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
