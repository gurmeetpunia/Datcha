-- The chat list in one query: each active match with its latest message, how many messages the
-- other person sent that you haven't read, and whether the match itself is still "new" (its
-- match notification is unread). SECURITY INVOKER: RLS on matches, messages and notifications
-- applies, so it only ever returns your own conversations.
create or replace function public.list_conversations()
returns table (
  match_id uuid,
  other_id uuid,
  matched_at timestamptz,
  last_message_at timestamptz,
  last_kind public.message_kind,
  last_body text,
  last_sender uuid,
  last_deleted boolean,
  unread int,
  is_new boolean
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    m.id,
    case when m.user_a = (select auth.uid()) then m.user_b else m.user_a end,
    m.created_at,
    m.last_message_at,
    lm.kind,
    lm.body,
    lm.sender,
    lm.deleted_at is not null,
    (
      select count(*)::int from public.messages u
      where u.match_id = m.id and u.read_at is null and u.deleted_at is null
        and u.sender is not null and u.sender <> (select auth.uid())
    ),
    exists (
      select 1 from public.notifications n
      where n.match_id = m.id and n.user_id = (select auth.uid()) and n.kind = 'match' and n.read_at is null
    )
  from public.matches m
  left join lateral (
    select x.kind, x.body, x.sender, x.deleted_at
    from public.messages x
    where x.match_id = m.id
    order by x.created_at desc
    limit 1
  ) lm on true
  where m.status = 'active' and (select auth.uid()) in (m.user_a, m.user_b)
  order by coalesce(m.last_message_at, m.created_at) desc;
$$;

revoke execute on function public.list_conversations() from public, anon;
grant execute on function public.list_conversations() to authenticated;
