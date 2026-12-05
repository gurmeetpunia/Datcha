# Deploying Datcha

Datcha runs on Vercel with the hosted Supabase project. The steps below need your own accounts:
type keys into the Vercel and Supabase dashboards yourself, never into a chat or a commit.

## 1. Create the Vercel project
1. vercel.com → Add New → Project → import the GitHub repo `gurmeetpunia/Datcha`.
2. Leave the framework (Next.js), root directory and build command as detected. `vercel.json` sets
   pnpm and pins the server to **Singapore (`sin1`)**, next to the Supabase project
   (`ap-southeast-1`). Every page makes a few database round trips, so this matters.

## 2. Environment variables
Vercel → Project → Settings → Environment Variables, for Production and Preview:

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Same page, the `anon` / publishable key |
| `NEXT_PUBLIC_SITE_URL` | Your production URL, e.g. `https://datcha.in` (optional: falls back to the Vercel URL) |

- `NEXT_PUBLIC_*` values are baked in at build time: after changing one, redeploy.
- Do **not** add `SUPABASE_SERVICE_ROLE_KEY`. The app doesn't use it, and it bypasses every
  security rule.

Then deploy (Deployments → Redeploy, or push to `main`).

## 3. Supabase auth settings
Supabase → Authentication → URL Configuration:
- **Site URL**: your production URL.
- **Redirect URLs**: add `https://<your-domain>/auth/callback`. For preview deployments, also add
  `https://*-<your-vercel-team>.vercel.app/auth/callback`.

Without these, the email link and Google sign-in fall back to localhost.

## 4. Google sign-in
The Google redirect goes to Supabase (`https://<project-ref>.supabase.co/auth/v1/callback`), so
nothing changes in Google Cloud for a new domain. But if the OAuth consent screen is still in
**Testing**, only listed test users can sign in: publish it (Google Cloud → OAuth consent screen →
Publish app) before inviting people.

## 5. Email
Supabase's built-in email sender has a low hourly limit and is meant for testing. Before real users,
set custom SMTP (for example Resend) under Authentication → Emails → SMTP Settings, and send
yourself a code to check the template.

## 6. Smoke test on the live URL
On a phone, ideally on mobile data:
- [ ] Landing loads; "Join Datcha" → `/auth`
- [ ] Email code arrives and signs you in; Google sign-in works
- [ ] Onboarding → publish → `/discover` shows today's edition
- [ ] With a second account: like each other → match moment → chat (typing, online, read receipts)
- [ ] Report / block / unmatch on the second account; `/admin` shows the report
- [ ] Settings → Download my data; delete the **second** account
- [ ] Unknown URL shows the Datcha 404

## 7. Before inviting real people
- The 20 sample profiles are labelled "Sample profile". Remove them when you have real members:
  `pnpm db:seed:remove:remote`.
- Make your moderators admins (see README, Status).
- Supabase advisor warnings are reviewed in DECISIONS 042.
