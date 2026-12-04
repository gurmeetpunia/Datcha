-- Dev data: three sample profiles send postcards to every real (non-seed, onboarded) user, so
-- /likes and matching can be tried without a second account. Run after supabase/seed.sql:
--   pnpm db:seed:likes:remote
-- Swipes are only allowed on people from your edition, so each sample first gets today's
-- edition containing those users. Everything here is removed by supabase/seed-remove.sql.
--   Sameer (18): plain like · Aanya (01): note on your main photo · Meera (02): super like on an answer
do $likes$
declare
  v_day date := private.edition_date();
  v_user record;
  v_seed record;
  v_photo uuid;
  v_prompt smallint;
begin
  for v_user in
    select p.id from public.profiles p where not p.is_seed and p.onboarded_at is not null
  loop
    select id into v_photo from public.photos where user_id = v_user.id order by is_primary desc, position limit 1;
    select prompt_id into v_prompt from public.profile_prompts where user_id = v_user.id order by position limit 1;

    for v_seed in
      select * from (values
        ('00000000-0000-4000-8000-000000000018'::uuid, 'like', null::text, null::text),
        ('00000000-0000-4000-8000-000000000001'::uuid, 'like', 'photo', 'Okay, this photo has main-character energy.'),
        ('00000000-0000-4000-8000-000000000002'::uuid, 'super', 'prompt', 'Strong agree. Tell me more over chai?')
      ) as s (id, kind, item, note)
    loop
      continue when not exists (select 1 from public.profiles where id = v_seed.id and is_seed);

      insert into public.editions (user_id, date, profile_ids, theme, issue_number)
      values (v_seed.id, v_day, array[v_user.id], 'romantic', 1)
      on conflict (user_id, date) do update
        set profile_ids = case
          when v_user.id = any (public.editions.profile_ids) then public.editions.profile_ids
          else public.editions.profile_ids || v_user.id
        end;

      insert into public.swipes (actor, target, kind, liked_item, note)
      values (
        v_seed.id,
        v_user.id,
        v_seed.kind::public.swipe_kind,
        case v_seed.item
          when 'photo' then case when v_photo is null then null else jsonb_build_object('type', 'photo', 'id', v_photo) end
          when 'prompt' then case when v_prompt is null then null else jsonb_build_object('type', 'prompt', 'id', v_prompt) end
        end,
        v_seed.note
      )
      on conflict (actor, target) do nothing;
    end loop;
  end loop;
end;
$likes$;
