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
- (note) Framer Motion not installed yet (installed in Phase 4 as `motion`)
- (note) No automated tests yet; component a11y only checked by hand (~~Lighthouse/axe pass in Phase 7~~ done)

## Phase 2: Auth, onboarding, photos, profile editor, preview
Built and checked end to end in a browser against the hosted Supabase project on 2026-12-04.

- [x] Supabase clients (`lib/supabase/{server,client,middleware}.ts`), `lib/auth.ts` current-user helper
- [x] `proxy.ts`: refreshes the session; signed out → `/auth?next=…`; not onboarded → `/onboarding`;
      onboarded users skip `/onboarding`. Verified in a browser: `/me` and `/onboarding/*` redirect to
      `/auth` with `next` preserved
- [x] Migration `20261203100000_profiles_onboarding.sql`: enums, profiles (18+ CHECK), preferences,
      photos (one-primary partial index, 6 max, path must be under own folder), interests + prompts
      catalogues (seeded), join tables, `reorder_photos`, `complete_onboarding`, RLS on every table,
      column grants, private `photos` bucket with owner-only storage policies. Applied to the hosted project
- [x] pgTAP `supabase/tests/profiles.test.sql`: signup creates profile, minor rejected, owner-only
      reads, no self-verify, foreign photo path rejected, onboarding can't complete early. 6/6 pass on the hosted project (2026-12-04), run as one
      rolled-back block via `supabase db query --remote` because `supabase test db` needs Docker
- [x] `types/database.ts` generated from the hosted project (`pnpm db:types:remote`)
- [x] `/auth`: email → 6-digit code → session; Google via OAuth + `/auth/callback`. Verified in a
      browser: "not configured" state without env; with a placeholder env, Zod error for a bad email,
      friendly error when Supabase is unreachable, typed email kept. Verified on the hosted project:
      sign-in by the default link email lands on `/onboarding/name`. Google sign-in verified too: it
      links to the same account when the Gmail matches. With custom SMTP (Resend) and the
      Datcha template, the 6-digit code arrives and signs in too
- [x] `/onboarding`: six static routes + `/onboarding/preview`, progress bar, back links, resumes at
      the first incomplete step, skipping ahead is redirected back, 18+ checked in Zod (IST) + Postgres.
      Verified: under-18 rejected, every step saves, preview shows the right age, publish → `/discover`,
      `/onboarding/*` → `/me` once published
- [x] Photos: browser resize to 1600px → WebP ≤4 MB (EXIF/GPS stripped), jpg/png/webp only, direct
      upload to private bucket, register via Server Action (orphan cleanup on failure), reorder /
      make main / remove with keyboard-accessible buttons, published profiles keep ≥3. Verified: 3 uploads,
      make main, removal blocked at 3
- [x] `/me`: the profile rendered as an EditionCard, per-section edit sheets reusing the onboarding
      forms, visibility toggle (visible / paused), sign out; `/me/preview` read-only preview. Verified:
      name edit saves, pause persists across reload; fixed a horizontal overflow from the edit chips
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm build` pass

## Phase 3: Database
Applied to the hosted project and tested there on 2026-12-05.

- [x] Migration `20261204100000_social_core.sql`: swipes, matches, icebreakers, messages,
      message_reactions, poll_votes, editions, pass_undos, blocks, reports, notifications. RLS on
      every table (deny by default), column-level grants, helpers in a non-exposed `private` schema
- [x] Swipe trigger: a like/super with a reciprocal like creates one ordered-pair match
      (`on conflict do nothing`, advisory lock against races), an icebreaker poll and two
      notifications; a one-sided like notifies the target; a pass never matches
- [x] Swipe rules: only people from your last two editions or who liked you; the liked photo/prompt
      must be theirs; note ≤140
- [x] `get_edition(p_date)`: builds and stores today's edition (19:00 IST boundary), both sides'
      preferences, excludes blocks, swiped, matched, paused, unfinished and photo-less profiles;
      likers and same city first. Checked against the real account (rolled back): 8 sample profiles
- [x] `public_profiles` view: age not birth date, approved photos, interests, prompts, `is_seed`;
      rows gated by `can_view_profile`
- [x] RPCs: `block_user`, `unmatch`, `undo_last_pass` (free once a day), `mark_messages_read`,
      `delete_message` (soft), `delete_my_account` (messages become "message deleted")
- [x] Rate limits in Postgres: 200 swipes/day, 60 messages/minute, 10 reports/day
- [x] Storage: others read photos only when they may see the profile; private `chat-media` bucket
      (`{match_id}/{uuid}.webp`) for members of an active match only
- [x] Realtime publication: messages, reactions, poll votes, matches, notifications
- [x] Seed: 20 `is_seed` profiles (`supabase/seed.sql`) that can't sign in, with illustrated
      placeholder photos in `public/seed` (no real people); `supabase/seed-remove.sql` deletes them.
      Seeded on the hosted project
- [x] pgTAP `supabase/tests/social.test.sql` (34 tests): a stranger can't read or post in a chat, a
      blocked user can't message, a pass never creates a match (minors: profiles test), plus editions,
      like visibility, notes, rate limits, undo, blocking, account deletion and anon access.
      40/40 pass on the hosted project via `pnpm db:test:remote` (rolled back, nothing kept)
- [x] `types/database.ts` regenerated; `pnpm typecheck`, `pnpm lint`, `pnpm build` pass

Not done in Phase 3, on purpose:
- (note) The 200 swipes/day limit has no test (it needs 200 eligible profiles); it uses the same
  trigger pattern as the tested message and report limits
- (note) Reply chips for new matches are built from both profiles' prompts in Phase 5, not stored
- (note) Account deletion removes Storage files from the app (Phase 6): Supabase blocks deleting
  storage objects from SQL

## Phase 4: Discover, postcards, likes, matching
Built and checked in a browser against the hosted project on 2026-12-05, at 390px (dark) and 1280px (light).

- [x] `/discover`: today's edition from `get_edition` (8 profiles, drops 19:00 IST, issue number + theme),
      one EditionCard at a time, "1 of N" counter, skeleton while loading, "edit your preferences"
      state when nobody fits. Verified: with the test account's preferences the edition holds Sameer
- [x] Swipe: drag right = like, left = pass (Motion, LIKE/PASS stamps, reduced motion respected),
      plus buttons and ← / → keys. Pass is optimistic and restored if the server refuses
- [x] Undo last pass, free once a day (`undo_last_pass`). Verified: pass → undo brings the profile back
      to the front; the button doesn't come back after the day's undo is spent
- [x] Like targets on every photo and prompt open PostcardComposer (note ≤140, or "Just like");
      super like from the action bar. Verified: a note on a prompt answer is sent and stored
- [x] Match moment: full-screen burgundy overlay, tilted "Greetings from {city}" postcard with both
      photos, "Send a message" (→ `/chats/{id}`) and "Keep discovering". Verified liking Sameer back
- [x] `/likes`: who liked you, what they liked (your photo or your answer) and their note; super likes
      starred; "See profile" sheet; "Like back" = instant match + overlay; "Pass" removes the card.
      Verified with Aanya (photo + note) and Meera (super like on an answer)
- [x] `/matches`: grid of active matches with "New" badges, linking to the chat
- [x] Dev data: `pnpm db:seed:likes:remote` makes three sample profiles like every real account
- [x] Fix: app navs read the path inside Suspense, so dynamic routes like `/chats/[matchId]` build
- [x] `public_profiles` rebuilt as a `security_invoker` view over `private.visible_profile_ids()`
      (migration `20261205100000`). Supabase's critical "Security Definer View" finding is gone;
      pgTAP 37/37 + 6/6 pass on the hosted project; Discover, Likes, Matches and photos re-checked
- [x] Signed-out visitors can no longer call `complete_onboarding` / `reorder_photos` (migration
      `20261205110000`, 2 new pgTAP tests, 8/8 pass). Advisor now shows only expected warnings
- (note) "New" clears when the chat is opened, which arrives in Phase 5; `/chats/[matchId]` is a placeholder
- (note) Matching, swipe limits and edition rules are enforced in Postgres and covered by the Phase 3
  pgTAP tests; the UI flows above were checked by hand, not by automated browser tests

## Phase 5: Chat
Built and checked in a browser against the hosted project on 2026-12-05, at 390px (light) and 1280px (dark).

- [x] `/chats`: conversations by latest activity with preview ("You: …", "Photo", "Poll: …", "message
      deleted"), time, unread count and "New match" state, from one RPC (`list_conversations`). Refreshes
      itself over Realtime. Verified: 55 unread showed and cleared live
- [x] `/chats/[matchId]`: header with photo, name, online/typing; tap for their profile; day separators;
      "You matched with … · Today"; 50 messages per page with "Load earlier" that keeps your place.
      Verified with 55 test messages (removed afterwards)
- [x] Messages arrive live (Postgres changes, RLS-filtered). Verified: a reply inserted for Aanya
      appeared without a reload
- [x] Sending is instant (client-chosen id, "sending" clock, replaced by the Realtime echo); failures
      restore the draft. Enter sends, Shift+Enter is a new line
- [x] Photos: compressed to WebP in the browser, uploaded to the private `chat-media` bucket, shown
      from signed URLs. Verified upload → message → signed image
- [x] Replies (quoted), reactions (one per person, six quick emoji), icebreaker poll voting, delete for
      everyone (an image's file is removed from Storage too). All verified
- [x] Read receipts: open chats mark the other person's messages read; your latest read message
      shows "Read" live. Verified both directions. Opening a chat clears the match's "New" badge
- [x] Suggested replies from both profiles (shared interest, their answers, their city) until you write
- [x] Typing indicator and online dot over a private Realtime channel per match; only active match
      members can join (`private.is_match_topic_member`, 3 pgTAP tests)
- [x] Sample profiles are labelled in the thread: they can't sign in, so they never reply
- [x] pgTAP: 44/44 social + 8/8 profile pass on the hosted project (7 new for chat list and channels)
- (note) Typing and online need a second signed-in person, so they're not verified end to end yet;
  try it with two real accounts. The channel itself joins, since messages, reads and reactions ride on it
- (note) No unread badge on the nav's Chats tab yet, and no push notifications (later phase)
- (note) Fixed during testing: Reply now moves focus to the message box; opening a long chat no
  longer pulls older pages in through read-receipt updates

## Phase 6: Safety
Built and checked in a browser against the hosted project on 2026-12-05, at 1280px and 390px (dark).

- [x] One "More options" menu wherever you meet someone: Discover (counter row), Likes (each card) and
      the chat header. Report, Block, and in a chat Unmatch, each behind a confirmation. Verified:
      blocking Meera from /likes removes her card (the empty state shows when it was the last one)
- [x] Report sheet: reason (6), optional details (≤1000), the photo when the reason is inappropriate
      photos, "also block". "Report message" on the other person's messages in a chat. Verified: a
      spam report against Sameer (sample) is stored and shows up in the export
- [x] Unmatch closes the chat for both and sends you back to /chats. Not clicked in the browser (it
      would have ended the test account's only chats); covered by the database tests
- [x] Settings: blocked people with Unblock (verified: unblocking Meera brings her postcard back),
      "Download my data", sign out, and an admin link for admins only
- [x] Data export: `/settings/export` returns `datcha-data-YYYY-MM-DD.json` (no-store) from
      `export_my_data()`: account, profile, preferences, prompts, interests, photos, likes and passes,
      matches, messages you sent, reactions, poll votes, blocks, reports you filed. Verified: 200 with
      every section
- [x] Delete account: typed DELETE confirmation; removes your photos and the chat photos you sent from
      Storage, then `delete_my_account()`, signs out and goes home. Verified: the button stays disabled
      until the word matches and Cancel closes it. **Not run on a real account**; deletion is covered
      by the database tests
- [x] Suspension: `profiles.suspended_at`. A suspended account is paused, its active matches close,
      and it can't swipe or send (triggers raise `account_suspended`, which the app explains)
- [x] Admins live in `private.admins` (never set from the app). `admin_reports`,
      `admin_resolve_report` (dismiss, remove photo, remove message, suspend) and `admin_reinstate`
      refuse everyone else, and every decision goes into `private.moderation_log`. Admins can read only
      reported photos and chat photos from Storage
- [x] `/admin`: Open / Actioned / Dismissed tabs; each report shows reason, when, who it's against
      (sample and suspended badges), who reported, open reports against them, details and the
      reported message or photo; note + actions; "Lift suspension" on closed reports. Non-admins get
      a 404. Verified: the 404, and as an admin the test report (card, badges, details) at 1280px
      and 390px; Dismiss with a note moves it to Dismissed and writes the note to the log. Suspend,
      remove and lift suspension are not clicked in the browser (suspending would close the test
      account's match); the RPCs behind them are tested
- [x] 20 new pgTAP tests (`safety.test.sql`), 72 in all, passing against the hosted project

## Phase 7: Polish and deploy
Checked on 2026-12-05 against a production build (`next start`) and the hosted Supabase project.

- [x] Skeletons: every signed-in page streams a skeleton shaped like its content. `/auth`'s skeleton
      now matches the form, which removed its layout shift (CLS 0.066 → 0.003)
- [x] Empty states on every list (likes, matches, chats, edition, blocked people, admin queue);
      /likes switches to its empty state when the last card goes
- [x] Error boundaries: `app/error.tsx`, `app/(app)/error.tsx` (keeps the navigation), and
      `app/global-error.tsx` (inline styles, follows the system theme). They show "Try again" and the
      error reference, never the message. **Not triggered in the browser**: there's no safe way to make
      the production build throw; they follow the Next 16.5 `retry` API
- [x] 404: `app/not-found.tsx` (own `<main>`, title) and `app/(app)/not-found.tsx` (inside the shell).
      Verified: an unknown URL (HTTP 404), a chat that doesn't exist, /admin for non-admins
- [x] Accessibility: Lighthouse 100 on /, /auth, /styleguide. axe-core 4.14 (WCAG 2.2 AA + best
      practice) on every signed-in page (discover, likes, matches, chats, a chat, me, preview,
      settings, admin), the report sheet and the 404: no violations after fixing card names on
      /likes and /matches (WCAG 2.5.3) and the poll heading level in chats
- [x] Lighthouse mobile (simulated slow 4G, 4× CPU), medians of several runs: **/ 91**, **/auth 92**
      (accessibility, best practices 100; SEO 100 on /, /auth is noindex on purpose). /styleguide
      ~87: a dev page that renders every component. Real (unthrottled) first paint is 0.5–0.8s
- [x] 3G (300 ms RTT, 700 kbps, 4× CPU): / first paint 2.4s, full 7.1s (388 KB); /auth first paint
      1.5s, full 6.5s (336 KB). Usable, but the fonts and the React runtime are most of the weight
- [x] Performance fixes: Caveat no longer preloaded, an unused Cormorant weight dropped, zod kept out
      of the /auth bundle (the server tells the form whether sign-in is configured)
- [x] Security headers (nosniff, frame DENY, referrer policy, permissions policy, HSTS), no
      `x-powered-by`. Verified on responses
- [x] Deploy config: `vercel.json` (pnpm, region `sin1` next to Supabase `ap-southeast-1`) and
      DEPLOY.md (env vars, Supabase redirect URLs, Google publishing, SMTP, smoke test)
- [x] **Deployed** at https://datcha.vercel.app (Vercel, functions in sin1). Checked on 2026-12-05:
      / 200, /auth 200 with sign-in configured, app routes redirect to /auth when signed out,
      unknown URLs 404 with the Datcha page, security headers present, sitemap/robots/OG image use
      the live domain. Lighthouse mobile on the live site: / 91–92, /auth 80–96 (the same React
      chunk took 190–760 ms between runs: this machine's CPU, not the site), accessibility and
      best practices 100
- [x] **Supabase redirect URLs** (DEPLOY.md §3) set; the Google OAuth app published with
      `/privacy` as its policy. Verified: "Continue with Google" on the live site returns to
      `datcha.vercel.app`, signs in and lands on /discover (before the fix it went to localhost)
- [x] Signed-in pages on the live site: /discover, /likes, /chats, /me, /settings answer 200, first
      byte 0.3–0.6s, complete 0.6–1.2s. The static shell is served from Vercel's edge cache
- [x] `/privacy`: privacy policy written from what the code actually stores, shows and deletes
      (GPS stripped from photos, deletion empties messages, reports kept without the account link,
      no analytics or ads). Linked from the landing footer, the sign-in page and the sitemap.
      Lighthouse 100 accessibility / SEO. Needed by Google to publish the OAuth app
- (note) No privacy contact email yet (your choice): set `product.legal.privacyContactEmail` in
  config/product.ts when you have a public address. Have the policy read by someone who knows Indian
  privacy law (DPDP Act) before a wide launch
- [ ] Email code sign-in on the live site (needs an inbox), and the DEPLOY.md §6 smoke test with a
      second account
- (note) Function region: `vercel.json` asks for sin1, but the response headers only show the edge
  (bom1); confirm in Vercel → Project → Settings → Functions
- (note) Signed-in pages can't be measured by Lighthouse (it can't sign in). In the browser they
  stream data in 0.6–1.2s from this machine; most of that is round trips to Supabase in Singapore
- (note) Typing, online status and real-to-real matching still need a second account (DEPLOY.md §6)
