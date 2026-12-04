-- Typing indicators and online presence travel over Realtime channels named `match:{match_id}`.
-- The app opens them as private channels, which Realtime authorizes against these policies on
-- realtime.messages: only the two members of an active match may listen or send. Without this,
-- anyone who knew a match id (say, after an unmatch) could watch someone type.
-- Message rows themselves arrive through Postgres changes, which follow the tables' own RLS.

create or replace function private.is_match_topic_member(p_topic text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_topic is null
    or p_topic !~ '^match:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  return private.is_match_member(substr(p_topic, 7)::uuid);
end;
$$;

revoke execute on function private.is_match_topic_member(text) from public, anon;
grant execute on function private.is_match_topic_member(text) to authenticated;

create policy "match channels: members listen" on realtime.messages
  for select to authenticated
  using (private.is_match_topic_member((select realtime.topic())));

create policy "match channels: members send" on realtime.messages
  for insert to authenticated
  with check (private.is_match_topic_member((select realtime.topic())));
