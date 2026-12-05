-- Phase 6: moderation, suspension, blocked list and data export (DECISIONS.md 038–041).

-- ─── Suspension ────────────────────────────────────────────────────────────
-- Set only by admins (no column grant). A suspended account is hidden (paused), its matches close,
-- and Postgres refuses its swipes and messages and any attempt to unpause itself.
alter table public.profiles add column suspended_at timestamptz;

create or replace function private.actor_not_suspended()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- to_jsonb: swipes has `actor`, messages has `sender`; naming a missing field would fail.
  v_user uuid := (to_jsonb(new) ->> case tg_table_name when 'swipes' then 'actor' else 'sender' end)::uuid;
begin
  if v_user is not null and exists (
    select 1 from public.profiles where id = v_user and suspended_at is not null
  ) then
    raise exception 'account_suspended' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- Named to sort first: Postgres fires same-event triggers alphabetically.
create trigger a_swipes_actor_not_suspended
before insert on public.swipes
for each row execute function private.actor_not_suspended();

create trigger a_messages_sender_not_suspended
before insert on public.messages
for each row execute function private.actor_not_suspended();

create or replace function private.profiles_keep_suspended_paused()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.suspended_at is not null and new.visibility = 'visible' then
    raise exception 'account_suspended' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger profiles_keep_suspended_paused
before update on public.profiles
for each row execute function private.profiles_keep_suspended_paused();

-- ─── Admins ────────────────────────────────────────────────────────────────
-- Lives in the private schema, which the API doesn't expose. Granted by hand in SQL:
--   insert into private.admins (user_id) select id from auth.users where email = '…';
create table private.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table private.admins enable row level security;
revoke all on private.admins from public, anon, authenticated;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from private.admins where user_id = (select auth.uid()));
$$;

-- Lets the app ask "am I an admin?" for the signed-in user only.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_admin();
$$;

-- Every moderation decision, kept even if the people involved delete their accounts.
create table private.moderation_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid,
  action text not null,
  report_id uuid,
  target uuid,
  note text,
  created_at timestamptz not null default now()
);
alter table private.moderation_log enable row level security;
revoke all on private.moderation_log from public, anon, authenticated;

-- ─── Admin RPCs ────────────────────────────────────────────────────────────
-- The report queue with what each report points at. Admins only; anyone else gets 42501.
create or replace function public.admin_reports(p_status public.report_status default 'open')
returns table (
  id uuid,
  created_at timestamptz,
  reason public.report_reason,
  details text,
  status public.report_status,
  resolved_at timestamptz,
  reporter_id uuid,
  reporter_name text,
  target_id uuid,
  target_name text,
  target_is_seed boolean,
  target_suspended boolean,
  target_open_reports int,
  message_id uuid,
  message_kind public.message_kind,
  message_body text,
  message_media_path text,
  message_deleted boolean,
  photo_id uuid,
  photo_path text,
  photo_status public.photo_status
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  return query
  select
    r.id, r.created_at, r.reason, r.details, r.status, r.resolved_at,
    r.reporter, rp.first_name,
    r.target, tp.first_name, coalesce(tp.is_seed, false), tp.suspended_at is not null,
    (select count(*)::int from public.reports o where o.target = r.target and o.status = 'open'),
    r.message_id, m.kind, m.body, m.media_path, m.deleted_at is not null,
    r.photo_id, ph.path, ph.status
  from public.reports r
  left join public.profiles rp on rp.id = r.reporter
  left join public.profiles tp on tp.id = r.target
  left join public.messages m on m.id = r.message_id
  left join public.photos ph on ph.id = r.photo_id
  where r.status = p_status
  order by r.created_at desc
  limit 200;
end;
$$;

-- Decide a report: dismiss, remove the reported photo or message, or suspend the person.
create or replace function public.admin_resolve_report(p_report_id uuid, p_action text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := auth.uid();
  v_report public.reports;
begin
  if not private.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  select * into v_report from public.reports where id = p_report_id for update;
  if not found or v_report.status <> 'open' then
    raise exception 'report_unavailable' using errcode = '22023';
  end if;

  case p_action
    when 'dismiss' then
      null;
    when 'remove_photo' then
      if v_report.photo_id is null then
        raise exception 'report_has_no_photo' using errcode = '22023';
      end if;
      update public.photos set status = 'rejected' where id = v_report.photo_id;
    when 'remove_message' then
      if v_report.message_id is null then
        raise exception 'report_has_no_message' using errcode = '22023';
      end if;
      update public.messages
      set deleted_at = coalesce(deleted_at, now()), body = null, media_path = null, poll_options = null,
          meta = meta || '{"removed_by_moderator": true}'::jsonb
      where id = v_report.message_id;
    when 'suspend' then
      if v_report.target is null then
        raise exception 'report_target_gone' using errcode = '22023';
      end if;
      update public.profiles set suspended_at = now(), visibility = 'paused' where id = v_report.target;
      update public.matches set status = 'unmatched'
      where (user_a = v_report.target or user_b = v_report.target) and status = 'active';
    else
      raise exception 'action_invalid' using errcode = '22023';
  end case;

  update public.reports
  set status = case when p_action = 'dismiss' then 'dismissed'::public.report_status else 'actioned'::public.report_status end,
      resolved_at = now(),
      resolved_by = v_admin
  where id = p_report_id;

  insert into private.moderation_log (admin_id, action, report_id, target, note)
  values (v_admin, p_action, p_report_id, v_report.target, nullif(btrim(p_note), ''));
end;
$$;

-- Lift a suspension. The profile stays paused until its owner turns it back on.
create or replace function public.admin_reinstate(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  update public.profiles set suspended_at = null where id = p_user and suspended_at is not null;
  if not found then
    raise exception 'not_suspended' using errcode = '22023';
  end if;
  insert into private.moderation_log (admin_id, action, target) values (auth.uid(), 'reinstate', p_user);
end;
$$;

-- Admins may view a photo or chat image only when it's the subject of a report.
create policy "photos bucket: admins read reported" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'photos' and private.is_admin() and exists (
      select 1 from public.reports r join public.photos ph on ph.id = r.photo_id where ph.path = objects.name
    )
  );
create policy "chat-media: admins read reported" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat-media' and private.is_admin() and exists (
      select 1 from public.reports r join public.messages m on m.id = r.message_id where m.media_path = objects.name
    )
  );

-- ─── Your blocked list ─────────────────────────────────────────────────────
-- Blocked people are hidden from public_profiles, so their names come from here.
create or replace function public.my_blocks()
returns table (user_id uuid, first_name text, blocked_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select b.blocked, p.first_name, b.created_at
  from public.blocks b
  join public.profiles p on p.id = b.blocked
  where b.blocker = (select auth.uid())
  order by b.created_at desc;
$$;

-- ─── Data export ───────────────────────────────────────────────────────────
-- Everything you created, as one JSON document. Other people appear only as an id and first name.
create or replace function public.export_my_data()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  return jsonb_build_object(
    'exported_at', now(),
    'account', (select jsonb_build_object('id', u.id, 'email', u.email, 'created_at', u.created_at)
                from auth.users u where u.id = v_uid),
    'profile', (select to_jsonb(p) - 'is_seed' from public.profiles p where p.id = v_uid),
    'preferences', (select to_jsonb(pr) from public.preferences pr where pr.user_id = v_uid),
    'photos', coalesce((select jsonb_agg(jsonb_build_object(
        'path', ph.path, 'position', ph.position, 'is_primary', ph.is_primary,
        'status', ph.status, 'created_at', ph.created_at) order by ph.position)
      from public.photos ph where ph.user_id = v_uid), '[]'),
    'interests', coalesce((select jsonb_agg(i.label order by i.label)
      from public.profile_interests pi join public.interests i on i.id = pi.interest_id
      where pi.user_id = v_uid), '[]'),
    'prompts', coalesce((select jsonb_agg(jsonb_build_object('question', pr.text, 'answer', pp.answer)
        order by pp.position)
      from public.profile_prompts pp join public.prompts pr on pr.id = pp.prompt_id
      where pp.user_id = v_uid), '[]'),
    'likes_and_passes', coalesce((select jsonb_agg(jsonb_build_object(
        'target', s.target, 'kind', s.kind, 'liked_item', s.liked_item, 'note', s.note,
        'created_at', s.created_at) order by s.created_at)
      from public.swipes s where s.actor = v_uid), '[]'),
    'matches', coalesce((select jsonb_agg(jsonb_build_object(
        'match_id', m.id, 'with', jsonb_build_object('id', o.id, 'first_name', o.first_name),
        'status', m.status, 'created_at', m.created_at) order by m.created_at)
      from public.matches m
      left join public.profiles o on o.id = case when m.user_a = v_uid then m.user_b else m.user_a end
      where v_uid in (m.user_a, m.user_b)), '[]'),
    'messages_sent', coalesce((select jsonb_agg(jsonb_build_object(
        'match_id', msg.match_id, 'kind', msg.kind, 'body', msg.body, 'media_path', msg.media_path,
        'reply_to', msg.reply_to, 'created_at', msg.created_at, 'deleted_at', msg.deleted_at)
        order by msg.created_at)
      from public.messages msg where msg.sender = v_uid), '[]'),
    'reactions', coalesce((select jsonb_agg(jsonb_build_object(
        'message_id', r.message_id, 'emoji', r.emoji, 'created_at', r.created_at))
      from public.message_reactions r where r.user_id = v_uid), '[]'),
    'poll_votes', coalesce((select jsonb_agg(jsonb_build_object(
        'message_id', v.message_id, 'option_index', v.option_index, 'created_at', v.created_at))
      from public.poll_votes v where v.user_id = v_uid), '[]'),
    'blocks', coalesce((select jsonb_agg(jsonb_build_object('blocked', b.blocked, 'created_at', b.created_at))
      from public.blocks b where b.blocker = v_uid), '[]'),
    'reports_filed', coalesce((select jsonb_agg(jsonb_build_object(
        'target', r.target, 'reason', r.reason, 'details', r.details, 'status', r.status,
        'created_at', r.created_at))
      from public.reports r where r.reporter = v_uid), '[]')
  );
end;
$$;

-- ─── Privileges ────────────────────────────────────────────────────────────
revoke execute on function
  private.is_admin(), public.is_admin(),
  public.admin_reports(public.report_status), public.admin_resolve_report(uuid, text, text),
  public.admin_reinstate(uuid), public.my_blocks(), public.export_my_data()
  from public, anon;
grant execute on function
  private.is_admin(), public.is_admin(),
  public.admin_reports(public.report_status), public.admin_resolve_report(uuid, text, text),
  public.admin_reinstate(uuid), public.my_blocks(), public.export_my_data()
  to authenticated;
revoke execute on function private.actor_not_suspended(), private.profiles_keep_suspended_paused()
  from public, anon, authenticated;
