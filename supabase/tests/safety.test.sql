-- pgTAP: Phase 6 guarantees for reports, moderation, suspension, the blocked list and data export.
-- Run locally with `pnpm db:test`, or against a hosted project with `pnpm db:test:remote`
-- (everything is rolled back). Test users live in Goa so seed profiles never interfere.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

-- R reports T (they're matched). M is an admin. S is a bystander.
insert into auth.users (id, email) values
  ('b0000000-0000-4000-8000-000000000001', 'r@test.local'),
  ('b0000000-0000-4000-8000-000000000002', 't@test.local'),
  ('b0000000-0000-4000-8000-000000000003', 'm@test.local'),
  ('b0000000-0000-4000-8000-000000000004', 's@test.local');

update public.profiles p set
  first_name = v.name, birth_date = date '1997-05-05', gender = v.gender::public.gender,
  city = 'goa', intention = 'long_term', onboarded_at = now()
from (values
  ('b0000000-0000-4000-8000-000000000001'::uuid, 'Rhea', 'woman'),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 'Tarun', 'man'),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 'Mira', 'woman'),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 'Sahil', 'man')
) as v (id, name, gender)
where p.id = v.id;

insert into private.admins (user_id) values ('b0000000-0000-4000-8000-000000000003');

insert into public.matches (user_a, user_b)
values ('b0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002');
select set_config('test.match', (
  select id::text from public.matches where user_a = 'b0000000-0000-4000-8000-000000000001'
), true);

insert into public.photos (user_id, path, position, is_primary)
values ('b0000000-0000-4000-8000-000000000002',
        'b0000000-0000-4000-8000-000000000002/' || gen_random_uuid()::text || '.webp', 0, true);
select set_config('test.photo', (
  select id::text from public.photos where user_id = 'b0000000-0000-4000-8000-000000000002'
), true);

insert into public.messages (match_id, sender, body)
values (current_setting('test.match')::uuid, 'b0000000-0000-4000-8000-000000000002', 'something nasty');
select set_config('test.message', (
  select id::text from public.messages where sender = 'b0000000-0000-4000-8000-000000000002'
), true);

-- ── Reporting ───────────────────────────────────────────────────────────────
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select is(public.is_admin(), false, 'ordinary users are not admins');
select throws_ok($$ select * from public.admin_reports() $$, '42501', null, 'non-admins can''t read the report queue');
select lives_ok(
  $$ insert into public.reports (target, message_id, reason, details)
     values ('b0000000-0000-4000-8000-000000000002', current_setting('test.message')::uuid, 'harassment', 'see message') $$,
  'a match can report a message'
);
select lives_ok(
  $$ insert into public.reports (target, photo_id, reason)
     values ('b0000000-0000-4000-8000-000000000002', current_setting('test.photo')::uuid, 'inappropriate_photos') $$,
  'a match can report a photo'
);
select lives_ok(
  $$ insert into public.reports (target, reason) values ('b0000000-0000-4000-8000-000000000002', 'fake_profile') $$,
  'a match can report a profile'
);
-- Report ids, read while the reporter can see them (admins go through admin_reports, not the table).
select set_config('test.r_message', (select id::text from public.reports where message_id is not null), true);
select set_config('test.r_photo', (select id::text from public.reports where photo_id is not null), true);
select set_config('test.r_profile', (select id::text from public.reports where message_id is null and photo_id is null), true);
select throws_ok(
  $$ select public.admin_resolve_report(current_setting('test.r_profile')::uuid, 'dismiss') $$,
  '42501', null, 'non-admins can''t resolve reports'
);

select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select is((select count(*)::int from public.reports), 0, 'the reported person can''t see reports about them');

-- ── Moderation ──────────────────────────────────────────────────────────────
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
select is(public.is_admin(), true, 'admins are recognised');
select is(
  (select message_body from public.admin_reports() where message_id is not null),
  'something nasty', 'the queue shows the reported message'
);

select lives_ok(
  $$ select public.admin_resolve_report(current_setting('test.r_message')::uuid, 'remove_message', 'abusive') $$,
  'an admin removes a reported message'
);
select lives_ok(
  $$ select public.admin_resolve_report(current_setting('test.r_photo')::uuid, 'remove_photo') $$,
  'an admin removes a reported photo'
);
select lives_ok(
  $$ select public.admin_resolve_report(current_setting('test.r_profile')::uuid, 'suspend') $$,
  'an admin suspends the reported person'
);

reset role;
select ok(
  (select deleted_at is not null and body is null from public.messages where id = current_setting('test.message')::uuid),
  'the removed message loses its content'
);
select is(
  (select status::text from public.photos where id = current_setting('test.photo')::uuid),
  'rejected', 'the removed photo is rejected, so nobody sees it'
);
select is(
  (select count(*)::int from private.moderation_log where target = 'b0000000-0000-4000-8000-000000000002'),
  3, 'every moderation decision is logged'
);

-- ── Suspension ──────────────────────────────────────────────────────────────
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select throws_ok(
  $$ update public.profiles set visibility = 'visible' where id = 'b0000000-0000-4000-8000-000000000002' $$,
  'P0001', 'account_suspended', 'a suspended person can''t unpause themselves'
);
select throws_ok(
  $$ insert into public.swipes (target, kind) values ('b0000000-0000-4000-8000-000000000004', 'like') $$,
  'P0001', 'account_suspended', 'a suspended person can''t like anyone'
);

select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$ select public.admin_reinstate('b0000000-0000-4000-8000-000000000002') $$,
  'an admin can lift a suspension'
);

-- ── Blocked list and export ─────────────────────────────────────────────────
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select public.block_user('b0000000-0000-4000-8000-000000000002');
select is((select first_name from public.my_blocks()), 'Tarun', 'your blocked list names the people you blocked');
select is(
  public.export_my_data() #>> '{profile,first_name}',
  'Rhea', 'the data export contains your profile'
);

select * from finish();
rollback;
