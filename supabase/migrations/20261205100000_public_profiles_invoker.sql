-- public_profiles becomes a security_invoker view (DECISIONS.md 033).
--
-- Before: the view ran as its owner, so RLS was skipped and one WHERE clause protected every
-- profile. Now the view runs with the caller's own permissions and reads from one function in
-- the private schema. That function starts from the short list of people the caller may see
-- (private.visible_profile_ids) and never scans the whole profiles table, so widening access
-- means changing that one function on purpose.
--
-- Columns, names and types are unchanged, so get_edition(), the generated types and the app
-- keep working as they are.

-- ─── Who you may see ───────────────────────────────────────────────────────
-- Yourself; never anyone across a block; anyone you're in an active match with; and, if
-- they're visible and onboarded, anyone in your edition from today or yesterday or who
-- liked you. Signed out: nobody.
create or replace function private.visible_profile_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select auth.uid() as uid
  ),
  matched as (
    select case when m.user_a = me.uid then m.user_b else m.user_a end as id
    from public.matches m, me
    where m.status = 'active' and (m.user_a = me.uid or m.user_b = me.uid)
  ),
  candidates as (
    select unnest(e.profile_ids) as id
    from public.editions e, me
    where e.user_id = me.uid and e.date >= private.edition_date() - 1
    union
    select s.actor
    from public.swipes s, me
    where s.target = me.uid and s.kind in ('like', 'super')
  )
  select me.uid from me where me.uid is not null
  union
  select x.id
  from matched x, me
  where x.id is not null and not private.blocked_between(me.uid, x.id)
  union
  select p.id
  from candidates c
  join public.profiles p on p.id = c.id
  cross join me
  where p.id <> me.uid
    and p.visibility = 'visible'
    and p.onboarded_at is not null
    and not private.blocked_between(me.uid, p.id);
$$;

-- The same rule as a yes/no, for policies (photos, storage). One definition, two shapes.
create or replace function private.can_view_profile(p_target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from private.visible_profile_ids() v (id) where v.id = p_target);
$$;

-- ─── What they see ─────────────────────────────────────────────────────────
-- Age instead of birth date; no email, no exact location; approved photos only.
create or replace function private.public_profile_rows()
returns table (
  id uuid,
  first_name text,
  age int,
  gender public.gender,
  pronouns text,
  city text,
  job text,
  bio text,
  intention public.intention,
  is_verified boolean,
  is_seed boolean,
  photos jsonb,
  interests jsonb,
  prompts jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    p.first_name,
    private.age_years(p.birth_date),
    p.gender,
    p.pronouns,
    p.city,
    p.job,
    p.bio,
    p.intention,
    p.is_verified,
    p.is_seed,
    coalesce((
      select jsonb_agg(
        jsonb_build_object('id', ph.id, 'path', ph.path, 'position', ph.position, 'is_primary', ph.is_primary)
        order by ph.position
      )
      from public.photos ph
      where ph.user_id = p.id and ph.status = 'approved'
    ), '[]'::jsonb),
    coalesce((
      select jsonb_agg(jsonb_build_object('slug', i.slug, 'label', i.label) order by i.label)
      from public.profile_interests pi
      join public.interests i on i.id = pi.interest_id
      where pi.user_id = p.id
    ), '[]'::jsonb),
    coalesce((
      select jsonb_agg(
        jsonb_build_object('prompt_id', pp.prompt_id, 'text', pr.text, 'answer', pp.answer, 'position', pp.position)
        order by pp.position
      )
      from public.profile_prompts pp
      join public.prompts pr on pr.id = pp.prompt_id
      where pp.user_id = p.id
    ), '[]'::jsonb)
  from private.visible_profile_ids() v (id)
  join public.profiles p on p.id = v.id
  where p.onboarded_at is not null;
$$;

-- ─── The view ──────────────────────────────────────────────────────────────
-- Same columns as before. Grants on the view are kept by CREATE OR REPLACE.
create or replace view public.public_profiles
with (security_invoker = true, security_barrier = true)
as
select
  r.id,
  r.first_name,
  r.age,
  r.gender,
  r.pronouns,
  r.city,
  r.job,
  r.bio,
  r.intention,
  r.is_verified,
  r.is_seed,
  r.photos,
  r.interests,
  r.prompts
from private.public_profile_rows() r;

-- ─── Privileges ────────────────────────────────────────────────────────────
-- New functions are executable by PUBLIC by default; only signed-in users may call these.
revoke execute on function
  private.visible_profile_ids(), private.public_profile_rows(), private.can_view_profile(uuid)
  from public, anon;
grant execute on function
  private.visible_profile_ids(), private.public_profile_rows(), private.can_view_profile(uuid)
  to authenticated;
