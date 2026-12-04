-- pgTAP: Phase 2 guarantees for profiles and photos.
-- Run locally with `pnpm db:test`, or on a hosted project with `pnpm db:test:remote` (rolled back).
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

-- Two users. The auth trigger creates their profile + preferences rows.
insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111', 'a@test.local'),
  ('22222222-2222-4222-8222-222222222222', 'b@test.local');

select is(
  (select count(*)::int from public.profiles where id in (
    '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222')),
  2,
  'signing up creates a profile row'
);

-- A minor can't be stored, even by a privileged role.
select throws_ok(
  $$ update public.profiles set birth_date = current_date - interval '17 years'
     where id = '11111111-1111-4111-8111-111111111111' $$,
  '23514',
  null,
  'a birth date under 18 violates the CHECK'
);

-- Act as user A.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

select is(
  (select count(*)::int from public.profiles),
  1,
  'a user reads only their own profile row'
);

select throws_ok(
  $$ update public.profiles set is_verified = true where id = '11111111-1111-4111-8111-111111111111' $$,
  '42501',
  null,
  'a user cannot verify themselves'
);

select throws_ok(
  $$ insert into public.photos (user_id, path)
     values ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp') $$,
  '23514',
  null,
  'a photo path must live under the owner''s folder'
);

select throws_ok(
  $$ select public.complete_onboarding() $$,
  '22023',
  'profile_incomplete',
  'onboarding cannot complete with an empty profile'
);

set local role anon;
select throws_ok($$ select public.complete_onboarding() $$, '42501', null, 'signed-out visitors can''t call complete_onboarding');
select throws_ok($$ select public.reorder_photos('{}') $$, '42501', null, 'signed-out visitors can''t call reorder_photos');
reset role;

select * from finish();
rollback;
