-- Removes every seed profile (profiles.is_seed = true) and everything that cascades from them:
-- photos rows, prompts, interests, swipes, editions entries' rows, notifications. Matches with
-- real users keep their row with the seed side set to null and are closed first.
update public.matches set status = 'unmatched'
where status = 'active'
  and (user_a in (select id from public.profiles where is_seed)
       or user_b in (select id from public.profiles where is_seed));

delete from auth.users
where id in (select id from public.profiles where is_seed);
