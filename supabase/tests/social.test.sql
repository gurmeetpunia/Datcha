-- pgTAP: Phase 3 guarantees for editions, swipes, matches, chat and safety.
-- Run locally with `pnpm db:test`, or against a hosted project with `pnpm db:test:remote`
-- (everything is rolled back). Test users live in Goa so seed profiles never interfere.
begin;
create extension if not exists pgtap with schema extensions;
select plan(44);

-- A: man wanting women · B, C: women wanting men · D: woman wanting women (mismatch)
-- E: paused woman · F: woman who hasn't finished onboarding
insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000001', 'a@test.local'),
  ('a0000000-0000-4000-8000-000000000002', 'b@test.local'),
  ('a0000000-0000-4000-8000-000000000003', 'c@test.local'),
  ('a0000000-0000-4000-8000-000000000004', 'd@test.local'),
  ('a0000000-0000-4000-8000-000000000005', 'e@test.local'),
  ('a0000000-0000-4000-8000-000000000006', 'f@test.local');

update public.profiles p set
  first_name = v.name,
  birth_date = date '1998-01-01',
  gender = v.gender::public.gender,
  city = 'goa',
  intention = 'long_term',
  visibility = v.visibility::public.visibility,
  onboarded_at = case when v.onboarded then now() end
from (values
  ('a0000000-0000-4000-8000-000000000001'::uuid, 'Asha', 'man', 'visible', true),
  ('a0000000-0000-4000-8000-000000000002'::uuid, 'Bina', 'woman', 'visible', true),
  ('a0000000-0000-4000-8000-000000000003'::uuid, 'Chitra', 'woman', 'visible', true),
  ('a0000000-0000-4000-8000-000000000004'::uuid, 'Divya', 'woman', 'visible', true),
  ('a0000000-0000-4000-8000-000000000005'::uuid, 'Esha', 'woman', 'paused', true),
  ('a0000000-0000-4000-8000-000000000006'::uuid, 'Fiza', 'woman', 'visible', false)
) as v (id, name, gender, visibility, onboarded)
where p.id = v.id;

update public.preferences set cities = '{goa}', genders = '{man}'
where user_id <> 'a0000000-0000-4000-8000-000000000001' and user_id::text like 'a0000000-%';
update public.preferences set genders = '{woman}'
where user_id in ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004');
update public.preferences set cities = '{goa}' where user_id = 'a0000000-0000-4000-8000-000000000001';

insert into public.photos (user_id, path, position, is_primary)
select p.id, p.id::text || '/' || gen_random_uuid()::text || '.webp', 0, true
from public.profiles p where p.id::text like 'a0000000-%';

insert into public.profile_prompts (user_id, prompt_id, answer, position)
select 'a0000000-0000-4000-8000-000000000002', id, 'Beach, book, nap.', 0
from public.prompts where slug = 'perfect-sunday';

select set_config('test.c_photo',
  (select id::text from public.photos where user_id = 'a0000000-0000-4000-8000-000000000003'), true);
select set_config('test.b_prompt',
  (select id::text from public.prompts where slug = 'perfect-sunday'), true);

select hasnt_column('public', 'public_profiles', 'birth_date', 'public_profiles never exposes a birth date');
select ok(
  (select 'security_invoker=true' = any (reloptions) from pg_class where oid = 'public.public_profiles'::regclass),
  'public_profiles runs with the caller''s permissions, not its owner''s'
);

-- ── Editions ────────────────────────────────────────────────────────────────
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;

select results_eq(
  $$ select id from public.get_edition() order by id $$,
  $$ values ('a0000000-0000-4000-8000-000000000002'::uuid), ('a0000000-0000-4000-8000-000000000003'::uuid) $$,
  'the edition suits both sides and skips paused, unfinished and mismatched profiles'
);
select is((select count(*)::int from public.editions), 1, 'the edition is stored for the day');
select is(
  (select first_name from public.public_profiles where id = 'a0000000-0000-4000-8000-000000000002'),
  'Bina', 'profiles in your edition are visible'
);
select is(
  (select count(*)::int from public.public_profiles where id = 'a0000000-0000-4000-8000-000000000004'),
  0, 'profiles outside your edition stay hidden'
);
select results_eq(
  $$ select id from public.public_profiles order by id $$,
  $$ values ('a0000000-0000-4000-8000-000000000001'::uuid), ('a0000000-0000-4000-8000-000000000002'::uuid),
            ('a0000000-0000-4000-8000-000000000003'::uuid) $$,
  'reading the whole view returns only you and your edition'
);

-- ── Swipes ──────────────────────────────────────────────────────────────────
select lives_ok(
  $$ insert into public.swipes (target, kind) values ('a0000000-0000-4000-8000-000000000003', 'pass') $$,
  'A passes C'
);
select throws_ok(
  $$ insert into public.swipes (target, kind) values ('a0000000-0000-4000-8000-000000000004', 'like') $$,
  '22023', 'swipe_target_unavailable', 'you can only swipe on people you were shown or who liked you'
);
select throws_ok(
  $$ insert into public.swipes (target, kind, note) values ('a0000000-0000-4000-8000-000000000002', 'like', repeat('x', 141)) $$,
  '23514', null, 'a postcard note is capped at 140 characters'
);
select throws_ok(
  $$ insert into public.swipes (target, kind, liked_item)
     values ('a0000000-0000-4000-8000-000000000002', 'like',
             jsonb_build_object('type', 'photo', 'id', current_setting('test.c_photo'))) $$,
  '22023', 'liked_item_invalid', 'a liked photo must belong to the person you like'
);
select lives_ok(
  $$ insert into public.swipes (target, kind, liked_item, note)
     values ('a0000000-0000-4000-8000-000000000002', 'like',
             jsonb_build_object('type', 'prompt', 'id', current_setting('test.b_prompt')::int),
             'Same, but with filter coffee') $$,
  'A likes B''s prompt with a note'
);

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
select is((select count(*)::int from public.get_edition()), 1, 'C''s edition holds A');
select lives_ok(
  $$ insert into public.swipes (target, kind) values ('a0000000-0000-4000-8000-000000000001', 'like') $$,
  'C likes A after A passed'
);
select is(
  (select count(*)::int from public.swipes where target = 'a0000000-0000-4000-8000-000000000002'),
  0, 'people can''t see likes between others'
);

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select is(
  (select note from public.swipes where actor = 'a0000000-0000-4000-8000-000000000001'),
  'Same, but with filter coffee', 'the person liked sees the note'
);
select is((select count(*)::int from public.get_edition()), 1, 'B''s edition holds A');
select lives_ok(
  $$ insert into public.swipes (target, kind) values ('a0000000-0000-4000-8000-000000000001', 'like') $$,
  'B likes A back'
);

reset role;
select is(
  (select count(*)::int from public.matches
   where 'a0000000-0000-4000-8000-000000000003' in (user_a, user_b)),
  0, 'a pass never creates a match, even when the other person likes you'
);
select is(
  (select count(*)::int from public.matches
   where user_a = 'a0000000-0000-4000-8000-000000000001' and user_b = 'a0000000-0000-4000-8000-000000000002'
     and status = 'active'),
  1, 'a mutual like creates exactly one match'
);
select set_config('test.match', (
  select id::text from public.matches
  where user_a = 'a0000000-0000-4000-8000-000000000001' and user_b = 'a0000000-0000-4000-8000-000000000002'
), true);
select is(
  (select count(*)::int from public.messages
   where match_id = current_setting('test.match')::uuid and kind = 'poll' and sender is null),
  1, 'the match opens with an icebreaker poll'
);
select is(
  (select count(*)::int from public.notifications
   where kind = 'match' and match_id = current_setting('test.match')::uuid),
  2, 'both people are notified of the match'
);

-- ── Chat access ─────────────────────────────────────────────────────────────
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
set local role authenticated;
select is(
  (select count(*)::int from public.messages where match_id = current_setting('test.match')::uuid),
  0, 'a stranger can''t read a chat'
);
select throws_ok(
  $$ insert into public.messages (match_id, body) values (current_setting('test.match')::uuid, 'hi') $$,
  '42501', null, 'a stranger can''t post into a chat'
);

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$ insert into public.messages (match_id, body) values (current_setting('test.match')::uuid, 'Hello!') $$,
  'a match member can message'
);

-- B sends 60 messages, reaching the 60-per-minute limit. (B, not A, so the blocking test below
-- isn't masked by A's rate limit.)
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$
begin
  for i in 1..60 loop
    insert into public.messages (match_id, body) values (current_setting('test.match')::uuid, 'msg ' || i);
  end loop;
end;
$$;
select throws_ok(
  $$ insert into public.messages (match_id, body) values (current_setting('test.match')::uuid, 'one too many') $$,
  'P0001', 'rate_limited', 'messages are limited to 60 a minute'
);

-- ── Chat list ───────────────────────────────────────────────────────────────
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select results_eq(
  $$ select unread, is_new from public.list_conversations() $$,
  $$ values (60, true) $$,
  'the chat list counts the other person''s unread messages and flags a new match'
);
select ok(public.mark_messages_read(current_setting('test.match')::uuid) >= 60, 'opening the chat marks their messages read');
select is((select unread from public.list_conversations()), 0, 'nothing is unread after reading');

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
select is((select count(*)::int from public.list_conversations()), 0, 'nobody else sees the conversation');
select ok(
  not private.is_match_topic_member('match:' || current_setting('test.match')),
  'nobody else can join the chat''s typing and presence channel'
);

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select ok(
  private.is_match_topic_member('match:' || current_setting('test.match')),
  'match members can join their chat channel'
);
select ok(not private.is_match_topic_member('match:not-a-uuid'), 'malformed channel names are refused');

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
do $$
begin
  for i in 1..10 loop
    insert into public.reports (target, reason) values ('a0000000-0000-4000-8000-000000000002', 'spam');
  end loop;
end;
$$;
select throws_ok(
  $$ insert into public.reports (target, reason) values ('a0000000-0000-4000-8000-000000000002', 'spam') $$,
  'P0001', 'rate_limited', 'reports are limited to 10 a day'
);

-- ── Undo ────────────────────────────────────────────────────────────────────
select is(public.undo_last_pass(), 'a0000000-0000-4000-8000-000000000003'::uuid, 'undo brings back the last pass');
select throws_ok($$ select public.undo_last_pass() $$, 'P0001', 'undo_limit_reached', 'undo is free once a day');

-- ── Blocking ────────────────────────────────────────────────────────────────
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select lives_ok($$ select public.block_user('a0000000-0000-4000-8000-000000000001') $$, 'B blocks A');

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select throws_ok(
  $$ insert into public.messages (match_id, body) values (current_setting('test.match')::uuid, 'still there?') $$,
  '42501', null, 'a blocked user can''t message'
);
select is(
  (select count(*)::int from public.public_profiles where id = 'a0000000-0000-4000-8000-000000000002'),
  0, 'blocked people disappear from each other'
);

set local role anon;
select throws_ok($$ select * from public.public_profiles $$, '42501', null, 'signed-out visitors can''t read profiles');
select throws_ok($$ select * from private.public_profile_rows() $$, '42501', null, 'signed-out visitors can''t call the profile function');

-- ── Account deletion ────────────────────────────────────────────────────────
set local role authenticated;
select lives_ok($$ select public.delete_my_account() $$, 'A deletes their account');

reset role;
select is(
  (select count(*)::int from public.messages
   where match_id = current_setting('test.match')::uuid and meta ? 'account_deleted'
     and body is null and sender is null and deleted_at is not null),
  1, 'messages from a deleted account become "message deleted"'
);
select is(
  (select count(*)::int from public.profiles where id = 'a0000000-0000-4000-8000-000000000001'),
  0, 'deleting the account removes the profile'
);

select * from finish();
rollback;
