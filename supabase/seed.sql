-- Datcha seed: 20 sample profiles, every one marked profiles.is_seed = true.
-- They can't sign in (no password, @datcha.invalid emails) and their photos are illustrated
-- placeholders in public/seed (no real people). The UI labels them as samples.
-- Runs automatically on `pnpm db:reset` (local). Hosted: `pnpm db:seed:remote`.
-- Remove everything: `pnpm db:seed:remove:remote` (supabase/seed-remove.sql). Safe to re-run.
do $seed$
declare
  r record;
  v_id uuid;
  v_n text;
begin
  for r in
    select * from (values
      (1, 'Aanya', 'woman', 'she/her', date '1996-03-12', 'bengaluru', 'Product designer',
        'Sketches strangers on the metro, politely. Will judge your font choices.',
        'long_term', '{man}', 26, 35, '{filter-coffee,art-galleries,indie-music,trekking,books}',
        'perfect-sunday', 'Cubbon Park at 7am, then a dosa bigger than my face.',
        'fall-for-you-if', 'you have a strong opinion about fonts and a stronger one about filter coffee.',
        'weirdly-good-at', 'Parallel parking on Church Street on a Saturday night.'),
      (2, 'Meera', 'woman', 'she/her', date '1995-08-02', 'bengaluru', 'Backend engineer',
        'Writes Go by day, questionable poetry by night. Both compile, eventually.',
        'long_term_open_short', '{man}', 27, 36, '{poetry,board-games,chai,cycling}',
        'controversial-take', 'Tabs over spaces, and I will die on this hill.',
        'chai-order', 'Cutting chai, extra adrak. I''m not here to play.',
        'looking-for', 'build a ridiculous Lego set and argue about the instructions.'),
      (3, 'Ishita', 'woman', 'she/her', date '1998-01-20', 'bengaluru', 'Pastry chef',
        'Professionally sweet, personally sarcastic.',
        'figuring_out', '{man}', 24, 33, '{baking,home-cooking,k-dramas,plants}',
        'comfort-food', 'Rasam rice. Cures everything, including heartbreak.',
        'unpopular-food', 'Pineapple belongs on pizza. Fight me, gently.',
        'simple-pleasures', 'The sound of butter hitting a hot pan.'),
      (4, 'Sana', 'woman', 'she/her', date '1994-11-05', 'bengaluru', 'Paediatrician',
        'I make kids laugh for a living. Adults are harder.',
        'long_term', '{man}', 28, 38, '{running,books,old-hindi-songs,travel}',
        'mom-would-say', 'Too busy, too stubborn, too right.',
        'dream-trip', 'Ladakh on a bike, with someone who can fix a puncture.',
        'dealbreaker', 'Being rude to waiters.'),
      (5, 'Kavya', 'woman', 'she/her', date '1999-06-30', 'bengaluru', 'UX researcher',
        'Asks "why?" five times. Professionally.',
        'friends_first', '{man,woman}', 23, 32, '{anime,gaming,street-food,stand-up-comedy}',
        'typical-friday', 'Open mic, then pani puri, then regretting the pani puri.',
        'learn-from-me', 'How to win any argument with a well-placed survey.',
        'playlist', 'Prateek Kuhad, on loop, unapologetically.'),
      (6, 'Riya', 'woman', 'she/her', date '1997-04-18', 'mumbai', 'Journalist',
        'Professional question-asker. Off duty, I just want vada pav.',
        'long_term', '{man}', 25, 34, '{writing,theatre,street-food,beaches}',
        'first-date', 'Marine Drive, two cutting chais, zero phones.',
        'green-flag', 'Reads the whole menu before asking what''s good.',
        'two-truths', 'I''ve interviewed a minister, I can''t swim, I once ate 14 vada pavs in a day.'),
      (7, 'Zoya', 'woman', 'she/her', date '1996-09-09', 'mumbai', 'Architect',
        'I notice ceilings. Give it a week and you will too.',
        'long_term_open_short', '{man}', 26, 35, '{photography,art-galleries,craft-beer,travel}',
        'perfect-sunday', 'Walking Kala Ghoda with a camera and no plan.',
        'weirdly-good-at', 'Guessing the year a building was made.',
        'fall-for-you-if', 'you sit through a three-hour heritage walk without complaining.'),
      (8, 'Priya', 'woman', 'she/her', date '1993-12-14', 'delhi', 'Lawyer',
        'I argue for a living, so I''ll let you win at Scrabble. Maybe.',
        'long_term', '{man}', 29, 38, '{board-games,biryani-debates,old-hindi-songs,yoga}',
        'controversial-take', 'Old Delhi biryani beats Lucknow''s. Yes, I said it.',
        'dealbreaker', 'Not texting back for three days and calling it "being busy".',
        'mom-would-say', 'Will argue with the GPS, and win.'),
      (9, 'Tara', 'woman', 'she/her', date '2000-02-25', 'pune', 'Data analyst',
        'Spreadsheets by day, Sinhagad treks by weekend.',
        'figuring_out', '{man}', 22, 30, '{trekking,cycling,chai,indie-music}',
        'typical-friday', 'Planning a 5am trek I''ll definitely regret at 4:45.',
        'simple-pleasures', 'Misal pav after a long ride.',
        'looking-for', 'find the best chai tapri in every city we visit.'),
      (10, 'Ananya', 'woman', 'she/her', date '1995-07-07', 'hyderabad', 'Product manager',
        'Ships features, not excuses. Also ships biryani to friends.',
        'long_term', '{man}', 27, 36, '{biryani-debates,startups,badminton,travel}',
        'comfort-food', 'Hyderabadi biryani with extra salan, no questions asked.',
        'green-flag', 'Says "let''s figure it out" instead of "whatever".',
        'dream-trip', 'Japan in cherry blossom season.'),
      (11, 'Nisha', 'woman', 'she/her', date '1997-10-21', 'chennai', 'Dance teacher',
        'Bharatanatyam on weekdays, Bollywood at weddings.',
        'long_term', '{man}', 25, 34, '{dancing,filter-coffee,beaches,old-hindi-songs}',
        'learn-from-me', 'Three mudras that double as excuses to leave a party.',
        'chai-order', 'Filter coffee in a davara tumbler. Chai is a phase.',
        'perfect-sunday', 'Besant Nagar beach, then sundal from the cart.'),
      (12, 'Leela', 'woman', 'she/her', date '1997-05-28', 'bengaluru', 'Climate researcher',
        'Studying monsoons, chasing sunsets.',
        'long_term_open_short', '{man,nonbinary}', 25, 35, '{volunteering,plants,trekking,photography}',
        'dream-trip', 'Meghalaya in the monsoon, obviously.',
        'unpopular-food', 'Karela is delicious. You just haven''t had my mum''s.',
        'looking-for', 'grow a balcony garden that actually survives.'),
      (13, 'Arjun', 'man', 'he/him', date '1995-05-15', 'bengaluru', 'Software engineer',
        'Debugs code and my cooking with equal patience.',
        'long_term', '{woman}', 24, 33, '{cricket,gym,startups,road-trips}',
        'weirdly-good-at', 'Reading cricket scores off a stranger''s phone from three seats away.',
        'fall-for-you-if', 'you laugh at my jokes before the punchline.',
        'first-date', 'Toit, then a long walk arguing about the best IPL team.'),
      (14, 'Kabir', 'man', 'he/him', date '1996-02-11', 'mumbai', 'Musician',
        'Plays the guitar badly and the tabla well.',
        'figuring_out', '{woman}', 23, 33, '{live-gigs,indie-music,poetry,chai}',
        'playlist', 'Whatever I wrote at 3am last night.',
        'controversial-take', 'Ghazals beat any breakup playlist.',
        'simple-pleasures', 'The first sip of chai on a cold morning.'),
      (15, 'Rohan', 'man', 'he/him', date '1993-09-03', 'delhi', 'Chef',
        'Will cook for you. Will also judge your spice tolerance.',
        'long_term', '{woman}', 25, 35, '{home-cooking,street-food,travel,football}',
        'comfort-food', 'Rajma chawal. Non-negotiable.',
        'mom-would-say', 'Feeds everyone, eats last.',
        'dream-trip', 'A street food crawl across Vietnam.'),
      (16, 'Vikram', 'man', 'he/him', date '1997-12-01', 'pune', 'Startup founder',
        'Building things. Sometimes they even work.',
        'long_term_open_short', '{woman}', 22, 32, '{startups,running,books,board-games}',
        'green-flag', 'Remembers the small thing you mentioned once.',
        'learn-from-me', 'How to pitch anything in 30 seconds.',
        'typical-friday', 'Shipping a feature at 9pm, then midnight Maggi.'),
      (17, 'Aditya', 'man', 'he/him', date '1998-04-22', 'hyderabad', 'Resident doctor',
        'On call more than I''d like. Off call, I''m on the badminton court.',
        'friends_first', '{woman}', 22, 31, '{badminton,biryani-debates,k-dramas,gaming}',
        'simple-pleasures', 'Sleeping eight hours. Allegedly.',
        'chai-order', 'Irani chai and Osmania biscuits, always.',
        'two-truths', 'I''ve delivered a baby, I''m scared of pigeons, I can juggle.'),
      (18, 'Sameer', 'man', 'he/him', date '1994-08-08', 'kolkata', 'Film editor',
        'I cut films for a living. I''ll never cut a long story short.',
        'long_term', '{man}', 25, 38, '{theatre,books,old-hindi-songs,photography}',
        'perfect-sunday', 'College Street books, then phuchka by the lake.',
        'first-date', 'A Satyajit Ray double bill, then a long argument about it.',
        'dealbreaker', 'Talking through the movie.'),
      (19, 'Ira', 'nonbinary', 'they/them', date '1998-03-03', 'mumbai', 'Illustrator',
        'Draws comics about my cat. The cat is not consulted.',
        'figuring_out', '{woman,nonbinary,man}', 22, 34, '{painting,anime,pets,live-gigs}',
        'weirdly-good-at', 'Drawing your portrait from memory after one coffee.',
        'looking-for', 'make a zine about the best vada pav stalls in the city.',
        'playlist', 'Lo-fi beats and the occasional Lata Mangeshkar.'),
      (20, 'Neel', 'nonbinary', 'they/them', date '1996-06-16', 'bengaluru', 'Sound engineer',
        'I can name the synth in any 80s song. Ask me.',
        'friends_first', '{man,nonbinary,woman}', 23, 35, '{live-gigs,cycling,craft-beer,gaming}',
        'controversial-take', 'Vinyl sounds worse than streaming. Sorry, purists.',
        'first-date', 'A gig at a tiny venue, then dosa at 1am.',
        'learn-from-me', 'How to make your laptop speakers sound decent.')
    ) as t (
      n, first_name, gender, pronouns, birth_date, city, job, bio, intention, genders, age_min, age_max,
      interests, p1, a1, p2, a2, p3, a3
    )
  loop
    v_n := lpad(r.n::text, 2, '0');
    v_id := ('00000000-0000-4000-8000-0000000000' || v_n)::uuid;

    -- handle_new_user() creates the empty profile and preferences rows.
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
      'seed-' || v_n || '@datcha.invalid', '', now(),
      '{"provider": "email", "providers": ["email"], "onboarded": true, "seed": true}', '{}', now(), now(),
      '', '', '', ''
    ) on conflict (id) do nothing;

    update public.profiles set
      first_name = r.first_name,
      birth_date = r.birth_date,
      gender = r.gender::public.gender,
      pronouns = r.pronouns,
      city = r.city,
      job = r.job,
      bio = r.bio,
      intention = r.intention::public.intention,
      visibility = 'visible',
      is_seed = true,
      onboarded_at = coalesce(onboarded_at, now())
    where id = v_id;

    update public.preferences set
      genders = r.genders::public.gender[],
      age_min = r.age_min,
      age_max = r.age_max
    where user_id = v_id;

    insert into public.profile_interests (user_id, interest_id)
    select v_id, i.id from public.interests i where i.slug = any (r.interests::text[])
    on conflict do nothing;

    insert into public.profile_prompts (user_id, prompt_id, answer, position)
    select v_id, pr.id, x.answer, x.position
    from (values (r.p1, r.a1, 0), (r.p2, r.a2, 1), (r.p3, r.a3, 2)) as x (slug, answer, position)
    join public.prompts pr on pr.slug = x.slug
    on conflict (user_id, position) do update set prompt_id = excluded.prompt_id, answer = excluded.answer;

    insert into public.photos (user_id, path, position, is_primary)
    values
      (v_id, 'seed/' || v_n || '-1.svg', 0, true),
      (v_id, 'seed/' || v_n || '-2.svg', 1, false),
      (v_id, 'seed/' || v_n || '-3.svg', 2, false)
    on conflict (path) do nothing;
  end loop;
end;
$seed$;
