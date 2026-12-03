-- Datcha · Phase 2: identity, profile, preferences, photos, interests, prompts.
-- Phase 3 adds swipes, matches, messages, editions, safety tables and the rest of the RLS.
-- Every table has RLS enabled; nothing is readable unless a policy allows it.

-- ─── Enums ─────────────────────────────────────────────────────────────────
create type public.gender as enum ('woman', 'man', 'nonbinary');
create type public.intention as enum ('long_term', 'long_term_open_short', 'figuring_out', 'friends_first');
create type public.visibility as enum ('visible', 'paused');
create type public.photo_status as enum ('pending', 'approved', 'rejected');

-- ─── Shared helpers ────────────────────────────────────────────────────────
-- Keeps updated_at current on any row update.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ─── profiles ──────────────────────────────────────────────────────────────
-- One row per auth user. Email lives only in auth.users and is never copied here.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text check (char_length(btrim(first_name)) between 1 and 40),
  -- 18+ only. Evaluated on every insert/update, so a minor can never be stored.
  birth_date date check (birth_date <= (current_date - interval '18 years')::date and birth_date > date '1900-01-01'),
  gender public.gender,
  pronouns text check (char_length(pronouns) <= 30),
  -- Mirrors CITIES in config/product.ts
  city text check (city in (
    'mumbai', 'delhi', 'bengaluru', 'hyderabad', 'chennai', 'kolkata', 'pune', 'ahmedabad',
    'jaipur', 'chandigarh', 'gurugram', 'noida', 'goa', 'kochi', 'indore', 'lucknow'
  )),
  job text check (char_length(job) <= 60),
  bio text check (char_length(bio) <= 300),
  intention public.intention,
  visibility public.visibility not null default 'visible',
  is_verified boolean not null default false,
  is_seed boolean not null default false,
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- ─── preferences ───────────────────────────────────────────────────────────
create table public.preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  genders public.gender[] not null default '{}',
  age_min smallint not null default 21 check (age_min >= 18),
  age_max smallint not null default 35 check (age_max <= 99),
  cities text[] not null default '{}',
  intentions public.intention[] not null default '{}',
  updated_at timestamptz not null default now(),
  constraint preferences_age_range check (age_min <= age_max)
);

create trigger preferences_set_updated_at
before update on public.preferences
for each row execute function public.set_updated_at();

-- Creates the empty profile + preferences rows the moment someone signs up,
-- so the app never has to handle "user without profile".
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  insert into public.preferences (user_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ─── photos ────────────────────────────────────────────────────────────────
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- Storage object path in the private `photos` bucket: {user_id}/{uuid}.webp
  path text not null unique,
  position smallint not null default 0 check (position between 0 and 9),
  is_primary boolean not null default false,
  -- Post-moderation: photos go live immediately and moderators can reject them (see DECISIONS.md).
  status public.photo_status not null default 'approved',
  created_at timestamptz not null default now(),
  constraint photos_path_owned check (path ~ ('^' || user_id::text || '/[0-9a-f-]{36}\.webp$'))
);

create index photos_user_position_idx on public.photos (user_id, position);
-- At most one primary photo per user.
create unique index photos_one_primary_per_user on public.photos (user_id) where is_primary;

-- Caps photos at 6 per user (product.profile.photos.max).
create or replace function public.enforce_photo_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.photos where user_id = new.user_id) >= 6 then
    raise exception 'photo_limit_reached' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger photos_enforce_limit
before insert on public.photos
for each row execute function public.enforce_photo_limit();

-- Rewrites positions in the given order and makes the first photo primary,
-- in one transaction so the "one primary" index never sees two.
create or replace function public.reorder_photos(p_photo_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_owned int;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select count(*) into v_owned
  from public.photos
  where user_id = v_uid and id = any (p_photo_ids);

  if v_owned <> cardinality(p_photo_ids)
     or v_owned <> (select count(*) from public.photos where user_id = v_uid) then
    raise exception 'photo_set_mismatch' using errcode = '22023';
  end if;

  update public.photos set is_primary = false where user_id = v_uid and is_primary;

  update public.photos p
  set position = o.ord - 1,
      is_primary = (o.ord = 1)
  from unnest(p_photo_ids) with ordinality as o (id, ord)
  where p.id = o.id and p.user_id = v_uid;
end;
$$;

-- ─── interests ─────────────────────────────────────────────────────────────
create table public.interests (
  id smallint generated always as identity primary key,
  slug text not null unique,
  label text not null,
  category text not null
);

create table public.profile_interests (
  user_id uuid not null references public.profiles (id) on delete cascade,
  interest_id smallint not null references public.interests (id) on delete cascade,
  primary key (user_id, interest_id)
);

-- Caps interests at 10 per user (product.profile.interests.max).
create or replace function public.enforce_interest_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.profile_interests where user_id = new.user_id) >= 10 then
    raise exception 'interest_limit_reached' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger profile_interests_enforce_limit
before insert on public.profile_interests
for each row execute function public.enforce_interest_limit();

-- ─── prompts ───────────────────────────────────────────────────────────────
create table public.prompts (
  id smallint generated always as identity primary key,
  slug text not null unique,
  text text not null,
  is_active boolean not null default true
);

create table public.profile_prompts (
  user_id uuid not null references public.profiles (id) on delete cascade,
  prompt_id smallint not null references public.prompts (id),
  answer text not null check (char_length(btrim(answer)) between 1 and 200),
  position smallint not null check (position between 0 and 2),
  created_at timestamptz not null default now(),
  primary key (user_id, position),
  unique (user_id, prompt_id)
);

-- ─── Onboarding completion ─────────────────────────────────────────────────
-- Marks onboarding complete only if every required piece exists, and mirrors the
-- flag into auth app_metadata for routing. The app can't set onboarded_at
-- directly (no column grant), so this is the single gate.
create or replace function public.complete_onboarding()
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_done timestamptz;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select * into v_profile from public.profiles where id = v_uid;

  if v_profile.first_name is null or v_profile.birth_date is null or v_profile.gender is null
     or v_profile.city is null or v_profile.intention is null then
    raise exception 'profile_incomplete' using errcode = '22023';
  end if;
  if (select cardinality(genders) from public.preferences where user_id = v_uid) = 0 then
    raise exception 'preferences_incomplete' using errcode = '22023';
  end if;
  if (select count(*) from public.profile_interests where user_id = v_uid) not between 3 and 10 then
    raise exception 'interests_incomplete' using errcode = '22023';
  end if;
  if (select count(*) from public.photos where user_id = v_uid) not between 3 and 6
     or not exists (select 1 from public.photos where user_id = v_uid and is_primary) then
    raise exception 'photos_incomplete' using errcode = '22023';
  end if;
  if (select count(*) from public.profile_prompts where user_id = v_uid) <> 3 then
    raise exception 'prompts_incomplete' using errcode = '22023';
  end if;

  update public.profiles
  set onboarded_at = coalesce(onboarded_at, now())
  where id = v_uid
  returning onboarded_at into v_done;

  -- Mirror the flag into app_metadata so the proxy can route without a DB query.
  -- Only the service role (or this definer function) can write app_metadata.
  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('onboarded', true)
  where id = v_uid;

  return v_done;
end;
$$;

-- ─── Row Level Security ────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.preferences enable row level security;
alter table public.photos enable row level security;
alter table public.interests enable row level security;
alter table public.profile_interests enable row level security;
alter table public.prompts enable row level security;
alter table public.profile_prompts enable row level security;

-- Column-level grants: users can never set is_verified, is_seed, onboarded_at or photo status.
revoke all on public.profiles, public.preferences, public.photos, public.interests,
  public.profile_interests, public.prompts, public.profile_prompts from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (first_name, birth_date, gender, pronouns, city, job, bio, intention, visibility)
  on public.profiles to authenticated;

grant select, update on public.preferences to authenticated;

grant select, delete on public.photos to authenticated;
grant insert (id, user_id, path, position, is_primary) on public.photos to authenticated;
grant update (position, is_primary) on public.photos to authenticated;

grant select on public.interests, public.prompts to authenticated;
grant select, insert, delete on public.profile_interests to authenticated;
grant select, insert, update, delete on public.profile_prompts to authenticated;

grant execute on function public.reorder_photos(uuid[]) to authenticated;
grant execute on function public.complete_onboarding() to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Owners only. Other people will read profiles through public_profiles / get_edition (Phase 3).
create policy "profiles: owner reads" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: owner updates" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "preferences: owner reads" on public.preferences
  for select to authenticated using (user_id = (select auth.uid()));
create policy "preferences: owner updates" on public.preferences
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "photos: owner reads" on public.photos
  for select to authenticated using (user_id = (select auth.uid()));
create policy "photos: owner inserts" on public.photos
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "photos: owner updates" on public.photos
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "photos: owner deletes" on public.photos
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "interests: catalogue readable" on public.interests
  for select to authenticated using (true);
create policy "prompts: catalogue readable" on public.prompts
  for select to authenticated using (is_active);

create policy "profile_interests: owner reads" on public.profile_interests
  for select to authenticated using (user_id = (select auth.uid()));
create policy "profile_interests: owner inserts" on public.profile_interests
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "profile_interests: owner deletes" on public.profile_interests
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "profile_prompts: owner reads" on public.profile_prompts
  for select to authenticated using (user_id = (select auth.uid()));
create policy "profile_prompts: owner inserts" on public.profile_prompts
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "profile_prompts: owner updates" on public.profile_prompts
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "profile_prompts: owner deletes" on public.profile_prompts
  for delete to authenticated using (user_id = (select auth.uid()));

-- ─── Storage: private photos bucket ───────────────────────────────────────
-- Path {user_id}/{uuid}.webp, 4 MB max. Served only through signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 4194304, array['image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "photos bucket: owner reads" on storage.objects
  for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "photos bucket: owner uploads" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "photos bucket: owner deletes" on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ─── Catalogue seed (production data, not fake profiles) ───────────────────
insert into public.interests (slug, label, category) values
  ('filter-coffee', 'Filter coffee', 'food'),
  ('chai', 'Chai', 'food'),
  ('street-food', 'Street food', 'food'),
  ('home-cooking', 'Home cooking', 'food'),
  ('baking', 'Baking', 'food'),
  ('biryani-debates', 'Biryani debates', 'food'),
  ('craft-beer', 'Craft beer', 'food'),
  ('trekking', 'Trekking', 'outdoors'),
  ('road-trips', 'Road trips', 'outdoors'),
  ('beaches', 'Beaches', 'outdoors'),
  ('cycling', 'Cycling', 'outdoors'),
  ('running', 'Running', 'fitness'),
  ('yoga', 'Yoga', 'fitness'),
  ('gym', 'Gym', 'fitness'),
  ('bouldering', 'Bouldering', 'fitness'),
  ('cricket', 'Cricket', 'sport'),
  ('football', 'Football', 'sport'),
  ('badminton', 'Badminton', 'sport'),
  ('bollywood', 'Bollywood', 'culture'),
  ('old-hindi-songs', 'Old Hindi songs', 'culture'),
  ('indie-music', 'Indie music', 'culture'),
  ('live-gigs', 'Live gigs', 'culture'),
  ('stand-up-comedy', 'Stand-up comedy', 'culture'),
  ('theatre', 'Theatre', 'culture'),
  ('art-galleries', 'Art galleries', 'culture'),
  ('poetry', 'Poetry', 'culture'),
  ('books', 'Books', 'culture'),
  ('anime', 'Anime', 'culture'),
  ('k-dramas', 'K-dramas', 'culture'),
  ('photography', 'Photography', 'creative'),
  ('painting', 'Painting', 'creative'),
  ('writing', 'Writing', 'creative'),
  ('dancing', 'Dancing', 'creative'),
  ('gaming', 'Gaming', 'indoors'),
  ('board-games', 'Board games', 'indoors'),
  ('plants', 'Plants', 'indoors'),
  ('pets', 'Pets', 'indoors'),
  ('volunteering', 'Volunteering', 'values'),
  ('startups', 'Startups', 'work'),
  ('travel', 'Travel', 'outdoors')
on conflict (slug) do nothing;

insert into public.prompts (slug, text) values
  ('perfect-sunday', 'A perfect Sunday looks like'),
  ('fall-for-you-if', 'I''ll fall for you if'),
  ('controversial-take', 'My most controversial take'),
  ('green-flag', 'The biggest green flag'),
  ('chai-order', 'My chai (or coffee) order says'),
  ('comfort-food', 'My ultimate comfort food'),
  ('first-date', 'Ideal first date in my city'),
  ('weirdly-good-at', 'I''m weirdly good at'),
  ('learn-from-me', 'I can teach you'),
  ('simple-pleasures', 'My simplest pleasure'),
  ('mom-would-say', 'My mom would describe me as'),
  ('looking-for', 'Together we could'),
  ('unpopular-food', 'A food opinion I''ll defend'),
  ('playlist', 'The song on repeat right now'),
  ('dream-trip', 'Next trip I''m dreaming about'),
  ('typical-friday', 'A typical Friday night'),
  ('dealbreaker', 'Non-negotiable for me'),
  ('two-truths', 'Two truths and a lie')
on conflict (slug) do nothing;
