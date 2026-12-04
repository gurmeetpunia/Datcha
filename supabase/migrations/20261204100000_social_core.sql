-- Datcha · Phase 3: swipes, matches, chat, editions, safety tables, and the logic around them.
-- RLS is enabled on every table and nothing is readable unless a policy allows it. Internal
-- helpers live in the `private` schema, which the API doesn't expose.
-- Numbers here mirror config/product.ts (edition size, drop time, note length, rate limits).

-- ─── Enums ─────────────────────────────────────────────────────────────────
create type public.swipe_kind as enum ('like', 'super', 'pass');
create type public.match_status as enum ('active', 'unmatched', 'blocked');
create type public.message_kind as enum ('text', 'image', 'poll', 'system');
create type public.report_reason as enum ('fake_profile', 'inappropriate_photos', 'harassment', 'spam', 'underage', 'other');
create type public.report_status as enum ('open', 'actioned', 'dismissed');
create type public.notification_kind as enum ('like', 'match', 'message');

-- ─── private schema: helpers used by policies, triggers and RPCs ───────────
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- Business numbers in one place on the database side. Mirrors config/product.ts.
create or replace function private.setting_int(p_key text)
returns int
language sql
immutable
set search_path = ''
as $$
  select case p_key
    when 'edition_size' then 8
    when 'swipes_per_day' then 200
    when 'messages_per_minute' then 60
    when 'reports_per_day' then 10
    when 'free_pass_undos_per_day' then 1
  end;
$$;

-- The edition "day" a moment belongs to. Editions drop at 19:00 IST, so 18:59 on 5 Dec
-- still belongs to the 4 Dec edition. Swipe limits and undos count per edition day too.
create or replace function private.edition_date(p_at timestamptz default now())
returns date
language sql
stable
set search_path = ''
as $$
  select ((p_at at time zone 'Asia/Kolkata') - interval '19 hours')::date;
$$;

-- When a given edition day starts (19:00 IST that date).
create or replace function private.edition_starts_at(p_date date)
returns timestamptz
language sql
immutable
set search_path = ''
as $$
  select (p_date + time '19:00') at time zone 'Asia/Kolkata';
$$;

-- Age in whole years today in India. Only ever exposed instead of birth_date.
create or replace function private.age_years(p_birth_date date)
returns int
language sql
stable
set search_path = ''
as $$
  select extract(year from age((now() at time zone 'Asia/Kolkata')::date, p_birth_date))::int;
$$;

-- ─── swipes ────────────────────────────────────────────────────────────────
-- One decision per (actor, target). A like can point at one photo or prompt and carry a note.
create table public.swipes (
  actor uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  target uuid not null references public.profiles (id) on delete cascade,
  kind public.swipe_kind not null,
  -- {"type": "photo", "id": "<photo uuid>"} or {"type": "prompt", "id": <prompt id>}
  liked_item jsonb,
  note text,
  created_at timestamptz not null default now(),
  primary key (actor, target),
  constraint swipes_not_self check (actor <> target),
  constraint swipes_note_length check (note is null or char_length(btrim(note)) between 1 and 140),
  constraint swipes_pass_is_plain check (kind <> 'pass' or (liked_item is null and note is null)),
  constraint swipes_liked_item_shape check (
    liked_item is null
    or (jsonb_typeof(liked_item) = 'object' and liked_item ->> 'type' in ('photo', 'prompt') and liked_item ? 'id')
  )
);

create index swipes_target_kind_idx on public.swipes (target, kind);
create index swipes_actor_created_idx on public.swipes (actor, created_at desc);

-- ─── matches ───────────────────────────────────────────────────────────────
-- Ordered pair, so (a, b) and (b, a) can't both exist. Users are set null (not cascaded) when an
-- account is deleted, so the other person's reports and the anonymised thread survive.
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid references public.profiles (id) on delete set null,
  user_b uuid references public.profiles (id) on delete set null,
  status public.match_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_message_at timestamptz,
  constraint matches_ordered check (user_a < user_b),
  constraint matches_pair unique (user_a, user_b)
);

create index matches_user_b_idx on public.matches (user_b);

create trigger matches_set_updated_at
before update on public.matches
for each row execute function public.set_updated_at();

-- ─── icebreakers (catalogue for the auto poll on every new match) ──────────
create table public.icebreakers (
  id smallint generated always as identity primary key,
  slug text not null unique,
  question text not null,
  options text[] not null check (cardinality(options) between 2 and 4),
  is_active boolean not null default true
);

-- ─── messages ──────────────────────────────────────────────────────────────
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  -- null for system messages (the icebreaker) and after the sender deletes their account
  sender uuid default auth.uid() references public.profiles (id) on delete set null,
  kind public.message_kind not null default 'text',
  body text,
  -- chat-media bucket: {match_id}/{uuid}.webp
  media_path text,
  poll_options text[],
  meta jsonb not null default '{}',
  reply_to uuid references public.messages (id) on delete set null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  deleted_at timestamptz,
  constraint messages_body_length check (body is null or char_length(btrim(body)) between 1 and 2000),
  -- Soft-deleted messages keep their row but lose their content.
  constraint messages_shape check (
    deleted_at is not null
    or (kind = 'text' and body is not null and media_path is null and poll_options is null)
    or (kind = 'image' and media_path is not null and poll_options is null)
    or (kind = 'poll' and body is not null and cardinality(poll_options) between 2 and 4)
    or (kind = 'system' and body is not null and sender is null)
  ),
  constraint messages_media_path check (
    media_path is null or media_path ~ ('^' || match_id::text || '/[0-9a-f-]{36}\.webp$')
  )
);

create index messages_match_created_idx on public.messages (match_id, created_at desc);
create index messages_sender_created_idx on public.messages (sender, created_at desc);

create table public.message_reactions (
  message_id uuid not null references public.messages (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id)
);

create table public.poll_votes (
  message_id uuid not null references public.messages (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  option_index smallint not null check (option_index between 0 and 3),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id)
);

-- ─── editions ──────────────────────────────────────────────────────────────
-- One stored edition per user per edition day. Only get_edition() writes here.
create table public.editions (
  user_id uuid not null references public.profiles (id) on delete cascade,
  date date not null,
  profile_ids uuid[] not null,
  -- One of EDITION_THEMES in config/product.ts, e.g. "romantic"
  theme text not null,
  issue_number int not null check (issue_number > 0),
  created_at timestamptz not null default now(),
  served_at timestamptz,
  primary key (user_id, date)
);

-- Free "undo last pass" uses, one row per use.
create table public.pass_undos (
  user_id uuid not null references public.profiles (id) on delete cascade,
  date date not null,
  target uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, created_at)
);

create index pass_undos_user_date_idx on public.pass_undos (user_id, date);

-- ─── safety ────────────────────────────────────────────────────────────────
create table public.blocks (
  blocker uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  blocked uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  constraint blocks_not_self check (blocker <> blocked)
);

create index blocks_blocked_idx on public.blocks (blocked);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid default auth.uid() references public.profiles (id) on delete set null,
  target uuid references public.profiles (id) on delete set null,
  match_id uuid references public.matches (id) on delete set null,
  message_id uuid references public.messages (id) on delete set null,
  photo_id uuid references public.photos (id) on delete set null,
  reason public.report_reason not null,
  details text check (details is null or char_length(details) <= 1000),
  status public.report_status not null default 'open',
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id) on delete set null,
  constraint reports_not_self check (reporter is null or reporter <> target)
);

create index reports_reporter_created_idx on public.reports (reporter, created_at desc);
create index reports_status_idx on public.reports (status, created_at);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind public.notification_kind not null,
  actor uuid references public.profiles (id) on delete cascade,
  match_id uuid references public.matches (id) on delete cascade,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index notifications_user_created_idx on public.notifications (user_id, created_at desc);

-- ─── Relationship helpers (security definer: they read across users) ───────

-- True if either user has blocked the other.
create or replace function private.blocked_between(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.blocks
    where (blocker = p_a and blocked = p_b) or (blocker = p_b and blocked = p_a)
  );
$$;

-- True if the caller is in this match and it's still active. Gates all chat access.
create or replace function private.is_match_member(p_match_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.matches m
    where m.id = p_match_id
      and m.status = 'active'
      and (select auth.uid()) in (m.user_a, m.user_b)
  );
$$;

-- Same check for a storage object named {match_id}/...
create or replace function private.is_match_member_path(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_folder text := (storage.foldername(p_name))[1];
begin
  if v_folder is null or v_folder !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  return private.is_match_member(v_folder::uuid);
end;
$$;

-- True if the caller may see this message's match (reactions, votes).
create or replace function private.can_access_message(p_message_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.messages msg
    where msg.id = p_message_id and private.is_match_member(msg.match_id)
  );
$$;

-- Who may see whose public profile. Yourself; otherwise never across a block, and only if:
-- you're in an active match, OR (they're visible AND they're in your edition from today or
-- yesterday, or they liked you). This is what keeps profiles from being enumerable.
create or replace function private.can_view_profile(p_target uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    return false;
  end if;
  if p_target = v_uid then
    return true;
  end if;
  if private.blocked_between(v_uid, p_target) then
    return false;
  end if;
  if exists (
    select 1 from public.matches m
    where m.status = 'active'
      and m.user_a = least(v_uid, p_target) and m.user_b = greatest(v_uid, p_target)
  ) then
    return true;
  end if;
  if not exists (
    select 1 from public.profiles p
    where p.id = p_target and p.visibility = 'visible' and p.onboarded_at is not null
  ) then
    return false;
  end if;
  return exists (
      select 1 from public.editions e
      where e.user_id = v_uid and e.date >= private.edition_date() - 1 and p_target = any (e.profile_ids)
    )
    or exists (
      select 1 from public.swipes s
      where s.actor = p_target and s.target = v_uid and s.kind in ('like', 'super')
    );
end;
$$;

-- Storage: may the caller read this object in the photos bucket?
create or replace function private.can_view_photo_object(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.photos ph
    where ph.path = p_name and ph.status = 'approved' and private.can_view_profile(ph.user_id)
  );
$$;

-- ─── public_profiles view ──────────────────────────────────────────────────
-- What other people see. Age instead of birth date; no email, no exact location; approved
-- photos only. Row access is decided by can_view_profile(), so the view can run as its owner
-- without exposing anyone you have no reason to see. See DECISIONS.md 020.
create view public.public_profiles
with (security_barrier = true)
as
select
  p.id,
  p.first_name,
  private.age_years(p.birth_date) as age,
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
  ), '[]'::jsonb) as photos,
  coalesce((
    select jsonb_agg(jsonb_build_object('slug', i.slug, 'label', i.label) order by i.label)
    from public.profile_interests pi
    join public.interests i on i.id = pi.interest_id
    where pi.user_id = p.id
  ), '[]'::jsonb) as interests,
  coalesce((
    select jsonb_agg(
      jsonb_build_object('prompt_id', pp.prompt_id, 'text', pr.text, 'answer', pp.answer, 'position', pp.position)
      order by pp.position
    )
    from public.profile_prompts pp
    join public.prompts pr on pr.id = pp.prompt_id
    where pp.user_id = p.id
  ), '[]'::jsonb) as prompts
from public.profiles p
where p.onboarded_at is not null
  and private.can_view_profile(p.id);

-- ─── Photos: allow static seed photos for is_seed profiles only ────────────
alter table public.photos drop constraint photos_path_owned;
alter table public.photos add constraint photos_path_owned check (
  path ~ ('^' || user_id::text || '/[0-9a-f-]{36}\.webp$')
  or path ~ '^seed/[0-9]{2}-[1-6]\.svg$'
);

-- Caps photos at 6 per user, and keeps seed/ paths (served from /public/seed) to seed profiles.
create or replace function public.enforce_photo_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.photos where user_id = new.user_id) >= 6 then
    raise exception 'photo_limit_reached' using errcode = 'check_violation';
  end if;
  if new.path like 'seed/%'
     and not coalesce((select is_seed from public.profiles where id = new.user_id), false) then
    raise exception 'seed_path_reserved' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

-- ─── Swipe logic ───────────────────────────────────────────────────────────

-- Before a swipe: stamp the time, enforce the daily limit, and make sure the target is someone
-- the actor was actually shown (their edition from today or yesterday) or who liked them first.
-- A liked photo or prompt must belong to the target.
create or replace function private.swipes_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day date := private.edition_date();
  v_item_id text;
begin
  new.created_at := now();

  if (
    select count(*) from public.swipes
    where actor = new.actor and created_at >= private.edition_starts_at(v_day)
  ) >= private.setting_int('swipes_per_day') then
    raise exception 'rate_limited' using errcode = 'P0001', detail = 'swipes_per_day';
  end if;

  if not exists (
    select 1 from public.profiles
    where id = new.target and onboarded_at is not null and visibility = 'visible'
  )
  or private.blocked_between(new.actor, new.target)
  or not (
    exists (
      select 1 from public.editions e
      where e.user_id = new.actor and e.date >= v_day - 1 and new.target = any (e.profile_ids)
    )
    or exists (
      select 1 from public.swipes s
      where s.actor = new.target and s.target = new.actor and s.kind in ('like', 'super')
    )
  ) then
    raise exception 'swipe_target_unavailable' using errcode = '22023';
  end if;

  if new.liked_item is not null then
    v_item_id := new.liked_item ->> 'id';
    if new.liked_item ->> 'type' = 'photo' then
      if v_item_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
         or not exists (
           select 1 from public.photos
           where id = v_item_id::uuid and user_id = new.target and status = 'approved'
         ) then
        raise exception 'liked_item_invalid' using errcode = '22023';
      end if;
    else
      if v_item_id !~ '^[0-9]{1,5}$'
         or not exists (
           select 1 from public.profile_prompts
           where user_id = new.target and prompt_id = v_item_id::int
         ) then
        raise exception 'liked_item_invalid' using errcode = '22023';
      end if;
    end if;
  end if;

  if new.note is not null then
    new.note := btrim(new.note);
  end if;
  return new;
end;
$$;

create trigger swipes_before_insert
before insert on public.swipes
for each row execute function private.swipes_before_insert();

-- After a like or super: if the other person already liked back, create the match (ordered pair,
-- on conflict do nothing), post the icebreaker poll, and notify both. Otherwise notify the target.
-- The advisory lock on the pair serialises two people liking each other at the same moment, so
-- the second transaction always sees the first like and exactly one match is created.
create or replace function private.swipes_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_a uuid := least(new.actor, new.target);
  v_b uuid := greatest(new.actor, new.target);
  v_match uuid;
  v_poll public.icebreakers;
begin
  if new.kind = 'pass' then
    return null;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_a::text || v_b::text, 0));

  if not exists (
    select 1 from public.swipes
    where actor = new.target and target = new.actor and kind in ('like', 'super')
  ) then
    insert into public.notifications (user_id, kind, actor, payload)
    values (new.target, 'like', new.actor, jsonb_build_object('swipe', new.kind));
    return null;
  end if;

  insert into public.matches (user_a, user_b)
  values (v_a, v_b)
  on conflict (user_a, user_b) do nothing
  returning id into v_match;

  if v_match is null then
    return null;
  end if;

  select * into v_poll from public.icebreakers where is_active order by random() limit 1;
  if found then
    insert into public.messages (match_id, sender, kind, body, poll_options, meta)
    values (v_match, null, 'poll', v_poll.question, v_poll.options,
            jsonb_build_object('icebreaker', v_poll.slug));
  end if;

  insert into public.notifications (user_id, kind, actor, match_id)
  values (new.actor, 'match', new.target, v_match),
         (new.target, 'match', new.actor, v_match);

  -- The earlier "like" notification is now superseded by the match.
  delete from public.notifications
  where kind = 'like' and user_id = new.actor and actor = new.target;

  return null;
end;
$$;

create trigger swipes_after_insert
after insert on public.swipes
for each row execute function private.swipes_after_insert();

-- ─── Message logic ─────────────────────────────────────────────────────────

-- Before a user's message: stamp the time, enforce 60/minute, keep replies inside the match,
-- and check poll options. System messages (sender null) come only from definer functions.
create or replace function private.messages_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.created_at := now();
  new.read_at := null;
  new.deleted_at := null;

  if new.sender is not null then
    new.meta := '{}'::jsonb;
    if (
      select count(*) from public.messages
      where sender = new.sender and created_at > now() - interval '1 minute'
    ) >= private.setting_int('messages_per_minute') then
      raise exception 'rate_limited' using errcode = 'P0001', detail = 'messages_per_minute';
    end if;
  end if;

  if new.reply_to is not null and not exists (
    select 1 from public.messages where id = new.reply_to and match_id = new.match_id
  ) then
    raise exception 'reply_outside_match' using errcode = '22023';
  end if;

  if new.kind = 'poll' and exists (
    select 1 from unnest(new.poll_options) o where char_length(btrim(o)) not between 1 and 60
  ) then
    raise exception 'poll_option_invalid' using errcode = '22023';
  end if;

  return new;
end;
$$;

create trigger messages_before_insert
before insert on public.messages
for each row execute function private.messages_before_insert();

-- Keeps matches.last_message_at current for the chat list.
create or replace function private.messages_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.matches set last_message_at = new.created_at where id = new.match_id;
  return null;
end;
$$;

create trigger messages_after_insert
after insert on public.messages
for each row execute function private.messages_after_insert();

-- A vote must name an option that exists on a live poll.
create or replace function private.poll_votes_validate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.messages
    where id = new.message_id and kind = 'poll' and deleted_at is null
      and new.option_index < cardinality(poll_options)
  ) then
    raise exception 'poll_option_invalid' using errcode = '22023';
  end if;
  new.created_at := now();
  return new;
end;
$$;

create trigger poll_votes_validate
before insert or update on public.poll_votes
for each row execute function private.poll_votes_validate();

-- ─── Report logic ──────────────────────────────────────────────────────────

-- Before a report: 10 per edition day, and you can only report someone you've actually
-- encountered (seen, matched or blocked). Message and photo must belong to the target.
create or replace function private.reports_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.status := 'open';
  new.created_at := now();
  new.resolved_at := null;
  new.resolved_by := null;

  if (
    select count(*) from public.reports
    where reporter = new.reporter and created_at >= private.edition_starts_at(private.edition_date())
  ) >= private.setting_int('reports_per_day') then
    raise exception 'rate_limited' using errcode = 'P0001', detail = 'reports_per_day';
  end if;

  if new.target is null or not (
    private.can_view_profile(new.target)
    or exists (select 1 from public.blocks where blocker = new.reporter and blocked = new.target)
    or exists (
      select 1 from public.matches
      where user_a = least(new.reporter, new.target) and user_b = greatest(new.reporter, new.target)
    )
  ) then
    raise exception 'report_target_unavailable' using errcode = '22023';
  end if;

  if new.message_id is not null and not exists (
    select 1 from public.messages msg
    join public.matches m on m.id = msg.match_id
    where msg.id = new.message_id and msg.sender = new.target
      and new.reporter in (m.user_a, m.user_b)
  ) then
    raise exception 'report_message_invalid' using errcode = '22023';
  end if;

  if new.photo_id is not null and not exists (
    select 1 from public.photos where id = new.photo_id and user_id = new.target
  ) then
    raise exception 'report_photo_invalid' using errcode = '22023';
  end if;

  return new;
end;
$$;

create trigger reports_before_insert
before insert on public.reports
for each row execute function private.reports_before_insert();

-- ─── RPCs ──────────────────────────────────────────────────────────────────

-- Today's edition for the caller: built on first request and stored, so it stays the same all
-- day. Candidates must suit BOTH people's preferences (gender, age, city, intention) and exclude
-- blocks in either direction, anyone already swiped or matched, paused and non-onboarded
-- profiles, and profiles without an approved main photo. People who already liked you and people
-- in your city come first. Returns only profiles not yet swiped, via public_profiles.
-- p_date may be today's edition date (default) or yesterday's, for clients crossing 19:00.
create or replace function public.get_edition(p_date date default null)
returns setof public.public_profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_today date := private.edition_date();
  v_date date := coalesce(p_date, private.edition_date());
  v_me public.profiles;
  v_my_age int;
  v_prefs public.preferences;
  v_ids uuid[];
  v_issue int;
  v_themes text[] := array['romantic', 'wanderer', 'foodie', 'night_owl', 'bookworm', 'homebody', 'adventurer'];
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if v_date not in (v_today, v_today - 1) then
    raise exception 'edition_date_invalid' using errcode = '22023';
  end if;

  select * into v_me from public.profiles where id = v_uid;
  if v_me.onboarded_at is null then
    raise exception 'not_onboarded' using errcode = '22023';
  end if;

  select profile_ids into v_ids from public.editions where user_id = v_uid and date = v_date;

  if v_ids is null and v_date = v_today then
    select * into v_prefs from public.preferences where user_id = v_uid;
    v_my_age := private.age_years(v_me.birth_date);

    select array_agg(c.id order by c.rank) into v_ids
    from (
      select p.id,
        row_number() over (
          order by
            exists (
              select 1 from public.swipes s
              where s.actor = p.id and s.target = v_uid and s.kind in ('like', 'super')
            ) desc,
            (p.city = v_me.city) desc,
            random()
        ) as rank
      from public.profiles p
      join public.preferences pr on pr.user_id = p.id
      where p.id <> v_uid
        and p.onboarded_at is not null
        and p.visibility = 'visible'
        and p.gender = any (v_prefs.genders)
        and v_me.gender = any (pr.genders)
        and private.age_years(p.birth_date) between v_prefs.age_min and v_prefs.age_max
        and v_my_age between pr.age_min and pr.age_max
        and (cardinality(v_prefs.cities) = 0 or p.city = any (v_prefs.cities))
        and (cardinality(pr.cities) = 0 or v_me.city = any (pr.cities))
        and (cardinality(v_prefs.intentions) = 0 or p.intention = any (v_prefs.intentions))
        and (cardinality(pr.intentions) = 0 or v_me.intention = any (pr.intentions))
        and not private.blocked_between(v_uid, p.id)
        and not exists (select 1 from public.swipes s where s.actor = v_uid and s.target = p.id)
        and not exists (
          select 1 from public.matches m
          where m.user_a = least(v_uid, p.id) and m.user_b = greatest(v_uid, p.id)
        )
        and exists (
          select 1 from public.photos ph
          where ph.user_id = p.id and ph.is_primary and ph.status = 'approved'
        )
    ) c
    where c.rank <= private.setting_int('edition_size');

    -- Nobody suitable yet: store nothing, so a later visit can try again today.
    if v_ids is null then
      return;
    end if;

    select count(*) + 1 into v_issue from public.editions where user_id = v_uid;

    insert into public.editions (user_id, date, profile_ids, theme, issue_number)
    values (v_uid, v_date, v_ids, v_themes[1 + ((v_issue - 1) % cardinality(v_themes))], v_issue)
    on conflict (user_id, date) do nothing;

    -- Another request may have stored it first; always serve the stored one.
    select profile_ids into v_ids from public.editions where user_id = v_uid and date = v_date;
  end if;

  if v_ids is null then
    return;
  end if;

  update public.editions set served_at = coalesce(served_at, now())
  where user_id = v_uid and date = v_date;

  return query
  select pp.*
  from unnest(v_ids) with ordinality as u (id, ord)
  join public.public_profiles pp on pp.id = u.id
  where not exists (select 1 from public.swipes s where s.actor = v_uid and s.target = u.id)
    and not exists (
      select 1 from public.matches m
      where m.user_a = least(v_uid, u.id) and m.user_b = greatest(v_uid, u.id)
    )
  order by u.ord;
end;
$$;

-- Undo the caller's most recent pass from this edition day. Free once per day
-- (product.undo.freePassUndosPerDay). Returns the profile that comes back.
create or replace function public.undo_last_pass()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_day date := private.edition_date();
  v_target uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if (select count(*) from public.pass_undos where user_id = v_uid and date = v_day)
     >= private.setting_int('free_pass_undos_per_day') then
    raise exception 'undo_limit_reached' using errcode = 'P0001';
  end if;

  select target into v_target
  from public.swipes
  where actor = v_uid and kind = 'pass' and created_at >= private.edition_starts_at(v_day)
  order by created_at desc
  limit 1;

  if v_target is null then
    raise exception 'nothing_to_undo' using errcode = '22023';
  end if;

  delete from public.swipes where actor = v_uid and target = v_target;
  insert into public.pass_undos (user_id, date, target) values (v_uid, v_day, v_target);
  return v_target;
end;
$$;

-- Block someone: record the block, mark any match between you as blocked (which closes the chat
-- for both), and drop notifications between you. After this, neither can see, swipe on, message
-- or be shown the other. One call, everything consistent.
create or replace function public.block_user(p_target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_target is null or p_target = v_uid or not exists (select 1 from public.profiles where id = p_target) then
    raise exception 'block_target_invalid' using errcode = '22023';
  end if;

  insert into public.blocks (blocker, blocked) values (v_uid, p_target) on conflict do nothing;

  update public.matches set status = 'blocked'
  where user_a = least(v_uid, p_target) and user_b = greatest(v_uid, p_target) and status <> 'blocked';

  delete from public.notifications
  where (user_id = v_uid and actor = p_target) or (user_id = p_target and actor = v_uid);
end;
$$;

-- Leave a match. The chat closes for both; nobody is notified.
create or replace function public.unmatch(p_match_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_match_member(p_match_id) then
    raise exception 'match_unavailable' using errcode = '22023';
  end if;
  update public.matches set status = 'unmatched' where id = p_match_id;
end;
$$;

-- Mark everything the other person sent in this match as read. Called when the thread is visible.
create or replace function public.mark_messages_read(p_match_id uuid)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  if not private.is_match_member(p_match_id) then
    raise exception 'match_unavailable' using errcode = '22023';
  end if;
  update public.messages
  set read_at = now()
  where match_id = p_match_id and read_at is null and sender is distinct from auth.uid();
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- Soft-delete one of your own messages: the row stays (so replies still make sense) but its
-- content is cleared. Removing an image file from chat-media is done by the app via Storage.
create or replace function public.delete_message(p_message_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.messages msg
  set deleted_at = now(), body = null, media_path = null, poll_options = null
  where msg.id = p_message_id
    and msg.sender = auth.uid()
    and msg.deleted_at is null
    and private.is_match_member(msg.match_id);
  if not found then
    raise exception 'message_unavailable' using errcode = '22023';
  end if;
end;
$$;

-- Delete the caller's account. Messages they sent become "message deleted" (content cleared,
-- sender removed), their matches close, then the auth user is deleted, which cascades to every
-- row they own. Storage files can't be deleted from SQL on Supabase, so the app removes the
-- user's photos and chat images through the Storage API first (Phase 6 server action).
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  update public.messages
  set body = null, media_path = null, poll_options = null,
      deleted_at = coalesce(deleted_at, now()),
      meta = meta || '{"account_deleted": true}'::jsonb
  where sender = v_uid;

  update public.matches set status = 'unmatched'
  where (user_a = v_uid or user_b = v_uid) and status = 'active';

  delete from auth.users where id = v_uid;
end;
$$;

-- ─── Row Level Security ────────────────────────────────────────────────────
alter table public.swipes enable row level security;
alter table public.matches enable row level security;
alter table public.icebreakers enable row level security;
alter table public.messages enable row level security;
alter table public.message_reactions enable row level security;
alter table public.poll_votes enable row level security;
alter table public.editions enable row level security;
alter table public.pass_undos enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;

revoke all on public.swipes, public.matches, public.icebreakers, public.messages,
  public.message_reactions, public.poll_votes, public.editions, public.pass_undos,
  public.blocks, public.reports, public.notifications, public.public_profiles
  from anon, authenticated;

-- Column grants: clients can never set timestamps, statuses, read receipts or system fields.
grant select on public.swipes to authenticated;
grant insert (actor, target, kind, liked_item, note) on public.swipes to authenticated;

grant select on public.matches to authenticated;

grant select on public.messages to authenticated;
grant insert (id, match_id, sender, kind, body, media_path, poll_options, reply_to) on public.messages to authenticated;

grant select, delete on public.message_reactions to authenticated;
grant insert (message_id, user_id, emoji) on public.message_reactions to authenticated;
grant update (emoji) on public.message_reactions to authenticated;

grant select, delete on public.poll_votes to authenticated;
grant insert (message_id, user_id, option_index) on public.poll_votes to authenticated;
grant update (option_index) on public.poll_votes to authenticated;

grant select on public.editions, public.pass_undos to authenticated;
grant select, delete on public.blocks to authenticated;

grant select on public.reports to authenticated;
grant insert (reporter, target, match_id, message_id, photo_id, reason, details) on public.reports to authenticated;

grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

grant select on public.public_profiles to authenticated;

-- Swipes: you see your own, plus likes aimed at you (for /likes) from people you haven't blocked.
create policy "swipes: actor reads own" on public.swipes
  for select to authenticated using (actor = (select auth.uid()));
create policy "swipes: target reads likes" on public.swipes
  for select to authenticated
  using (target = (select auth.uid()) and kind in ('like', 'super') and not private.blocked_between(actor, target));
create policy "swipes: actor inserts own" on public.swipes
  for insert to authenticated with check (actor = (select auth.uid()));

create policy "matches: members read active" on public.matches
  for select to authenticated
  using (status = 'active' and (select auth.uid()) in (user_a, user_b));

-- icebreakers: no client access (the poll is copied into the message).

create policy "messages: members read" on public.messages
  for select to authenticated using (private.is_match_member(match_id));
create policy "messages: members send" on public.messages
  for insert to authenticated
  with check (
    sender = (select auth.uid())
    and kind in ('text', 'image', 'poll')
    and private.is_match_member(match_id)
  );

create policy "message_reactions: members read" on public.message_reactions
  for select to authenticated using (private.can_access_message(message_id));
create policy "message_reactions: own insert" on public.message_reactions
  for insert to authenticated
  with check (user_id = (select auth.uid()) and private.can_access_message(message_id));
create policy "message_reactions: own update" on public.message_reactions
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and private.can_access_message(message_id));
create policy "message_reactions: own delete" on public.message_reactions
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "poll_votes: members read" on public.poll_votes
  for select to authenticated using (private.can_access_message(message_id));
create policy "poll_votes: own insert" on public.poll_votes
  for insert to authenticated
  with check (user_id = (select auth.uid()) and private.can_access_message(message_id));
create policy "poll_votes: own update" on public.poll_votes
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and private.can_access_message(message_id));
create policy "poll_votes: own delete" on public.poll_votes
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "editions: owner reads" on public.editions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "pass_undos: owner reads" on public.pass_undos
  for select to authenticated using (user_id = (select auth.uid()));

-- Blocks are created only through block_user(); you can see and lift your own.
create policy "blocks: blocker reads" on public.blocks
  for select to authenticated using (blocker = (select auth.uid()));
create policy "blocks: blocker unblocks" on public.blocks
  for delete to authenticated using (blocker = (select auth.uid()));

create policy "reports: reporter reads own" on public.reports
  for select to authenticated using (reporter = (select auth.uid()));
create policy "reports: reporter files" on public.reports
  for insert to authenticated with check (reporter = (select auth.uid()));

create policy "notifications: owner reads" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "notifications: owner marks read" on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ─── Function privileges ───────────────────────────────────────────────────
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function
  private.blocked_between(uuid, uuid),
  private.is_match_member(uuid),
  private.is_match_member_path(text),
  private.can_access_message(uuid),
  private.can_view_profile(uuid),
  private.can_view_photo_object(text),
  private.age_years(date),
  private.edition_date(timestamptz),
  private.edition_starts_at(date),
  private.setting_int(text)
  to authenticated;

revoke execute on function
  public.get_edition(date), public.undo_last_pass(), public.block_user(uuid), public.unmatch(uuid),
  public.mark_messages_read(uuid), public.delete_message(uuid), public.delete_my_account()
  from public, anon;
grant execute on function
  public.get_edition(date), public.undo_last_pass(), public.block_user(uuid), public.unmatch(uuid),
  public.mark_messages_read(uuid), public.delete_message(uuid), public.delete_my_account()
  to authenticated;

-- ─── Storage ───────────────────────────────────────────────────────────────
-- Other people may read a photo object only if they may see its approved photo row.
create policy "photos bucket: viewers read approved" on storage.objects
  for select to authenticated
  using (bucket_id = 'photos' and private.can_view_photo_object(name));

-- Chat images: {match_id}/{uuid}.webp, readable and writable only by the two members of an
-- active match. The uploader can delete their own file.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat-media', 'chat-media', false, 4194304, array['image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "chat-media: members read" on storage.objects
  for select to authenticated
  using (bucket_id = 'chat-media' and private.is_match_member_path(name));
create policy "chat-media: members upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'chat-media'
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$'
    and private.is_match_member_path(name)
  );
create policy "chat-media: uploader deletes" on storage.objects
  for delete to authenticated
  using (bucket_id = 'chat-media' and owner_id = (select auth.uid())::text);

-- ─── Realtime ──────────────────────────────────────────────────────────────
-- Postgres changes for chat. Realtime applies the same RLS, so members only get their own rows.
-- Typing and presence use Broadcast/Presence and never touch the database.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime
      add table public.messages, public.message_reactions, public.poll_votes,
                public.matches, public.notifications;
  end if;
end;
$$;

-- ─── Icebreaker catalogue ──────────────────────────────────────────────────
-- Slugs let the app translate later; question/options are the English fallback.
insert into public.icebreakers (slug, question, options) values
  ('chai-or-espresso', 'Chai or espresso?', array['Chai', 'Espresso']),
  ('mountains-or-beaches', 'Mountains or beaches?', array['Mountains', 'Beaches']),
  ('biryani-city', 'Settle this: best biryani?', array['Hyderabadi', 'Lucknowi', 'Kolkata', 'Ambur']),
  ('morning-or-night', 'Early bird or night owl?', array['Early bird', 'Night owl']),
  ('window-or-aisle', 'Window seat or aisle?', array['Window', 'Aisle']),
  ('weekend-plan', 'Ideal weekend: trek or ghar pe movie marathon?', array['Trek', 'Movie marathon']),
  ('street-or-fine', 'Street food or fine dining?', array['Street food', 'Fine dining']),
  ('dogs-or-cats', 'Dogs or cats?', array['Dogs', 'Cats', 'Both, obviously']),
  ('books-or-podcasts', 'Books or podcasts?', array['Books', 'Podcasts']),
  ('monsoon-plan', 'First monsoon rain: pakode or a long drive?', array['Pakode', 'Long drive'])
on conflict (slug) do nothing;
