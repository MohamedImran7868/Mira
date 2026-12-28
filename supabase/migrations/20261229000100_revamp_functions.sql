-- Database functions the new server functions call. Each one either finishes completely or changes nothing.


create function public.malaysia_day(at timestamptz default now()) returns date
language sql stable set search_path to '' as $$ select (at at time zone 'Asia/Kuala_Lumpur')::date $$;

-- ---------- limits ----------
/* Counts one hit in the current window. False once the limit is passed. */
create function public.allow_hit(p_key text, p_seconds integer, p_limit integer) returns boolean
language sql set search_path to '' as $$
  insert into public.rate_hits as r (key, window_start)
  values (p_key, to_timestamp(floor(extract(epoch from now()) / p_seconds) * p_seconds))
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning r.hits <= p_limit;
$$;

create function public.count_message(p_guest boolean) returns void
language sql set search_path to '' as $$
  insert into public.hourly_messages as h (day, hour, users, guests)
  values (public.malaysia_day(), extract(hour from now() at time zone 'Asia/Kuala_Lumpur'),
    case when p_guest then 0 else 1 end, case when p_guest then 1 else 0 end)
  on conflict (day, hour) do update set users = h.users + excluded.users, guests = h.guests + excluded.guests;
$$;

create function public.count_total(p_field text, p_by integer default 1) returns void
language plpgsql set search_path to '' as $$
begin
  if p_field not in ('chats', 'guest_chats', 'helpful', 'unhelpful', 'crisis_replies') then
    raise exception 'Unknown total';
  end if;
  execute format(
    'insert into public.daily_totals as d (day, %1$I) values (public.malaysia_day(), greatest($1, 0))
     on conflict (day) do update set %1$I = greatest(d.%1$I + $1, 0)', p_field) using p_by;
end;
$$;

create function public.count_open(p_item uuid, p_day date) returns void
language sql set search_path to '' as $$
  insert into public.library_opens as o (item_id, day, opens)
  select id, p_day, 1 from public.library_items where id = p_item and deleted_at is null
  on conflict (item_id, day) do update set opens = o.opens + 1;
$$;

/* 'ok', 'guest_limit' for this connection, or 'mira_busy' when all guests together used their share. */
create function public.take_guest_turn(p_connection text, p_each integer, p_pool integer) returns text
language plpgsql set search_path to '' as $$
declare used integer;
begin
  -- One at a time, so a burst can't slip past the shared limit.
  perform pg_advisory_xact_lock(hashtext('guest_turns'));
  select coalesce(sum(messages), 0) into used from public.guest_usage where day = public.malaysia_day();
  if used >= p_pool then return 'mira_busy'; end if;

  insert into public.guest_usage as g (connection, day, messages)
  values (p_connection, public.malaysia_day(), 1)
  on conflict (connection, day) do update set messages = g.messages + 1 where g.messages < p_each;
  if not found then return 'guest_limit'; end if;
  return 'ok';
end;
$$;

create function public.give_turn_back(p_user uuid, p_connection text) returns void
language plpgsql set search_path to '' as $$
begin
  update public.chat_usage set messages = greatest(messages - 1, 0)
  where user_id = p_user and day = public.malaysia_day();
  update public.guest_usage set messages = greatest(messages - 1, 0)
  where connection = p_connection and day = public.malaysia_day();
end;
$$;

-- ---------- accounts ----------
create function public.create_profile(
  p_user uuid, p_name text, p_email text, p_language text, p_version text, p_guess_mood boolean, p_preferences jsonb
) returns void language plpgsql set search_path to '' as $$
begin
  insert into public."user" ("userID", user_name, user_email, role, "isProfile_set")
  values (p_user, p_name, p_email, 'student', 'set');
  insert into public.students ("userID", status) values (p_user, 'active');
  insert into public.preferences (user_id, language, look, pip, effects, scene_moving, guess_mood)
  values (
    p_user, p_language,
    coalesce(p_preferences ->> 'look', 'device'),
    coalesce((p_preferences ->> 'pip')::boolean, true),
    (p_preferences ->> 'effects')::boolean,
    coalesce((p_preferences ->> 'sceneMoving')::boolean, true),
    p_guess_mood
  );
  insert into public.consents (user_id, kind, version, language, agreed) values
    (p_user, 'terms', p_version, p_language, true),
    (p_user, 'privacy', p_version, p_language, true),
    (p_user, 'moods', p_version, p_language, p_guess_mood);
end;
$$;

/* Turns an invitation into an admin account. Null when the link was used, cancelled or is too old. */
create function public.accept_invitation(p_token_hash text, p_user uuid, p_name text, p_contact text) returns uuid
language plpgsql set search_path to '' as $$
declare invitation public.invitations;
begin
  select * into invitation from public.invitations
  where token_hash = p_token_hash and status = 'sent' and expires_at > now()
  for update;
  if not found then return null; end if;

  insert into public."user" ("userID", user_name, user_email, role, "isProfile_set")
  values (p_user, p_name, invitation.email, 'admin', 'set');
  insert into public.admin ("userID", admin_contact, areas) values (p_user, p_contact, invitation.areas);
  insert into public.preferences (user_id) values (p_user);
  update public.invitations
  set status = 'registered', accepted_at = now(), user_id = p_user, token_hash = null
  where id = invitation.id;
  insert into public.activities (user_id, actor_name, action_type, entity_type, entity_name, message)
  values (p_user, p_name, 'joined', 'admin', p_name, p_name || ' joined as an admin');
  return invitation.id;
end;
$$;

/* 'ok', 'not_found' or 'last_super_admin' */
create function public.change_super_admin(p_user uuid, p_super boolean) returns text
language plpgsql set search_path to '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('super_admins'));
  if not p_super and not exists (
    select 1 from public.admin where super_admin = 'yes' and "userID" <> p_user
  ) then return 'last_super_admin'; end if;
  update public.admin set super_admin = case when p_super then 'yes' else 'no' end::public.super_admin
  where "userID" = p_user;
  return case when found then 'ok' else 'not_found' end;
end;
$$;

create function public.remove_admin(p_user uuid) returns text
language plpgsql set search_path to '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('super_admins'));
  if not exists (select 1 from public.admin where "userID" = p_user) then return 'not_found'; end if;
  if not exists (select 1 from public.admin where super_admin = 'yes' and "userID" <> p_user) then
    return 'last_super_admin';
  end if;
  perform public.delete_auth_user(p_user);
  return 'ok';
end;
$$;

-- ---------- one person's own things ----------
/* A tap always wins. A guess only moves the day towards the heaviest feeling of that day. */
create function public.save_mood(p_user uuid, p_day date, p_mood smallint, p_source text) returns void
language sql set search_path to '' as $$
  insert into public.moods as m (user_id, day, mood, source) values (p_user, p_day, p_mood, p_source)
  on conflict (user_id, day) do update
    set mood = excluded.mood, source = excluded.source, updated_at = now()
    where excluded.source = 'tap'
      or (m.source = 'guess'
        and array_position('{2,1,3,4,5}'::smallint[], excluded.mood) > array_position('{2,1,3,4,5}'::smallint[], m.mood));
$$;

create function public.delete_all_chats(p_user uuid) returns void
language sql set search_path to '' as $$
  delete from public.chatsession where studentid = (select studentid from public.students where "userID" = p_user);
  delete from public.moods where user_id = p_user;
$$;

create function public.search_chats(p_user uuid, p_words text)
returns table (chat_id uuid, name text, last_message_at timestamptz, found text)
language sql stable set search_path to '' as $$
  select c.chatid, c.chat_name, c.last_message_at, hit.message_content
  from public.chatsession c
  join public.students s on s.studentid = c.studentid and s."userID" = p_user
  left join lateral (
    select m.message_content from public.message m
    where m.chatid = c.chatid and strpos(lower(m.message_content), lower(p_words)) > 0
    order by m.message_timestamp desc limit 1
  ) hit on true
  where hit.message_content is not null or strpos(lower(c.chat_name), lower(p_words)) > 0
  order by c.last_message_at desc
  limit 50;
$$;

-- ---------- numbers for admins ----------
/* Everyone's moods as one total. Null until 10 people have one, so nobody can be picked out. */
create function public.mood_totals(p_days integer) returns jsonb
language sql stable set search_path to '' as $$
  with counted as (
    select m.user_id, m.mood from public.moods m
    join public.preferences p on p.user_id = m.user_id and p.count_me
    where m.day > public.malaysia_day() - p_days
  )
  select case when (select count(distinct user_id) from counted) >= 10 then (
    select jsonb_agg(coalesce(n.amount, 0) order by k.mood)
    from generate_series(1, 5) as k(mood)
    left join (select mood, count(*) as amount from counted group by mood) n on n.mood = k.mood
  ) end;
$$;

create function public.dashboard_numbers(p_days integer) returns jsonb
language sql stable set search_path to '' as $$
  with span as (select public.malaysia_day() as today, public.malaysia_day() - p_days as from_day, public.malaysia_day() - 2 * p_days as before_day),
  days as (select generate_series((select from_day + 1 from span), (select today from span), interval '1 day')::date as day),
  a_day as (
    select d.day, coalesce(sum(h.users), 0) as users, coalesce(sum(h.guests), 0) as guests
    from days d left join public.hourly_messages h on h.day = d.day group by d.day
  ),
  totals as (
    select
      coalesce(sum(chats) filter (where day > from_day), 0) as chats,
      coalesce(sum(chats) filter (where day <= from_day), 0) as chats_before,
      coalesce(sum(guest_chats) filter (where day > from_day), 0) as guest_chats,
      coalesce(sum(guest_chats) filter (where day <= from_day), 0) as guest_chats_before
    from public.daily_totals, span where day > before_day
  ),
  people as (
    select count(*) as users,
      count(*) filter (where public.malaysia_day(created_at) > (select from_day from span)) as new_users
    from public."user" where role = 'student'
  ),
  ratings as (
    select public.malaysia_day(created_at) > (select from_day from span) as recent, feedback_rating as rating
    from public.feedback where public.malaysia_day(created_at) > (select before_day from span)
  )
  select jsonb_build_object(
    'users', people.users, 'newUsers', people.new_users,
    'chats', totals.chats, 'chatsBefore', totals.chats_before,
    'guestChats', totals.guest_chats, 'guestChatsBefore', totals.guest_chats_before,
    'rating', (select round(avg(rating), 1) from ratings where recent),
    'ratingBefore', (select round(avg(rating), 1) from ratings where not recent),
    'stars', (select jsonb_agg((select count(*) from ratings r where r.recent and r.rating = s) order by s desc) from generate_series(1, 5) s),
    'days', (select jsonb_agg(jsonb_build_object('day', day, 'users', users, 'guests', guests) order by day) from a_day),
    'hours', (
      select jsonb_agg(coalesce(n.messages, 0) order by w, slot)
      from generate_series(1, 7) w cross join generate_series(0, 7) slot
      left join (
        select extract(isodow from h.day)::int as weekday, h.hour / 3 as part, sum(h.users + h.guests) as messages
        from public.hourly_messages h, span where h.day > span.from_day group by 1, 2
      ) n on n.weekday = w and n.part = slot
    ),
    'usedToday', (select coalesce(sum(users + guests), 0) from public.hourly_messages, span where day = today),
    'guestsUsedToday', (select coalesce(sum(messages), 0) from public.guest_usage, span where day = today),
    'moods', public.mood_totals(p_days)
  )
  from people, totals;
$$;

create function public.weekly_numbers() returns jsonb
language sql stable set search_path to '' as $$
  with weeks as (
    select w, public.malaysia_day() - (11 - w) * 7 as last_day from generate_series(0, 11) w
  )
  select jsonb_build_object(
    'newUsers', (select jsonb_agg((
      select count(*) from public."user" u
      where u.role = 'student' and public.malaysia_day(u.created_at) between last_day - 6 and last_day) order by w) from weeks),
    'ratings', (select jsonb_agg((
      select round(avg(f.feedback_rating), 1) from public.feedback f
      where public.malaysia_day(f.created_at) between last_day - 6 and last_day) order by w) from weeks),
    'helpful', (select jsonb_agg((
      select case when sum(d.helpful + d.unhelpful) > 0 then round(100.0 * sum(d.helpful) / sum(d.helpful + d.unhelpful)) end
      from public.daily_totals d where d.day between last_day - 6 and last_day) order by w) from weeks),
    'stars', (select jsonb_agg((
      select count(*) from public.feedback f
      where f.feedback_rating = s and f.created_at > now() - interval '90 days') order by s desc) from generate_series(1, 5) s),
    'reasons', (select jsonb_object_agg(r, (
      select count(*) from public.reply_reports p where p.reason = r and p.created_at > now() - interval '90 days'))
      from unnest(array['misunderstood', 'cold', 'wrong', 'harmful']) r),
    'users', (select count(*) from public."user" where role = 'student'),
    'chattedThisWeek', (
      select count(distinct user_id) from public.chat_usage where messages > 0 and day > public.malaysia_day() - 7)
  );
$$;

/* Null when fewer than 10, so a small number can't point at anyone. */
create function public.crisis_replies_this_week() returns integer
language sql stable set search_path to '' as $$
  select case when sum(crisis_replies) >= 10 then sum(crisis_replies)::integer end
  from public.daily_totals where day > public.malaysia_day() - 7;
$$;

-- ---------- health and security ----------
create function public.log_attack(p_kind text, p_outcome text, p_address text, p_place text, p_email text) returns void
language plpgsql set search_path to '' as $$
begin
  -- The same trick from the same place within an hour is one line with a count.
  update public.security_events set hits = hits + 1, last_at = now(), outcome = p_outcome
  where id = (
    select id from public.security_events
    where kind = p_kind and address = p_address and place = p_place
      and account_email is not distinct from p_email and last_at > now() - interval '1 hour'
    order by last_at desc limit 1
  );
  if not found then
    insert into public.security_events (kind, outcome, address, place, account_email)
    values (p_kind, p_outcome, p_address, p_place, p_email);
  end if;
end;
$$;

-- ---------- jobs ----------
create function public.tidy_up() returns void
language sql set search_path to '' as $$
  delete from public.guest_usage where day < public.malaysia_day();
  delete from public.rate_hits where window_start < now() - interval '2 days';
  delete from public.security_events where last_at < now() - interval '30 days';
  delete from public.blocked_addresses where blocked_until < now();
  delete from public.health_checks where checked_at < now() - interval '7 days';
  delete from public.reply_times where created_at < now() - interval '7 days';
  delete from public.library_items where deleted_at < now() - interval '30 days';
  delete from public.feedback where created_at < now() - interval '2 years';
  delete from public.reply_reports where created_at < now() - interval '2 years';
  delete from public.activities where created_at < now() - interval '2 years';
  delete from public.daily_totals where day < public.malaysia_day() - 730;
  delete from public.hourly_messages where day < public.malaysia_day() - 730;
  delete from public.content_copies where created_at < now() - interval '90 days';
  update public.invitations set status = 'expired', token_hash = null where status = 'sent' and expires_at < now();
$$;

create function public.copy_content() returns void
language sql set search_path to '' as $$
  insert into public.content_copies (content)
  select jsonb_build_object(
    'library', (select jsonb_agg(to_jsonb(l)) from public.library_items l),
    'helplines', (select jsonb_agg(to_jsonb(h)) from public.helplines h),
    'starters', (select jsonb_agg(to_jsonb(c)) from public.chat_starters c),
    'settings', (select to_jsonb(s) from public.settings s)
  );
$$;

create function public.due_reminders() returns table (user_id uuid, email text, purpose text, language text)
language sql set search_path to '' as $$
  -- Marked as sent while they are picked, so two runs can't send the same one.
  update public.reminders r set last_sent_on = public.malaysia_day()
  from public."user" u, public.preferences p
  where u."userID" = r.user_id and p.user_id = r.user_id and r.is_on
    and extract(isodow from now() at time zone 'Asia/Kuala_Lumpur')::smallint = any (r.days)
    and r.last_sent_on is distinct from public.malaysia_day()
    and (now() at time zone 'Asia/Kuala_Lumpur')::time - r.at between interval '0' and interval '45 minutes'
  returning r.user_id, u.user_email::text, r.purpose, p.language;
$$;

create function public.unused_accounts(p_warned boolean) returns table (user_id uuid, email text)
language sql stable set search_path to '' as $$
  select u."userID", u.user_email::text
  from public."user" u join auth.users a on a.id = u."userID"
  where u.role = 'student'
    and greatest(a.last_sign_in_at, a.created_at,
      (select max(c.day)::timestamptz from public.chat_usage c where c.user_id = u."userID")) < now() - interval '2 years'
    and case when p_warned then u.unused_warned_at < now() - interval '30 days' else u.unused_warned_at is null end;
$$;

-- Nobody but the server can call any of these.
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname = any (array[
      'malaysia_day', 'allow_hit', 'count_message', 'count_total', 'count_open', 'take_guest_turn', 'give_turn_back', 'create_profile',
      'accept_invitation', 'change_super_admin', 'remove_admin', 'save_mood', 'delete_all_chats', 'search_chats',
      'mood_totals', 'dashboard_numbers', 'weekly_numbers', 'crisis_replies_this_week', 'log_attack', 'tidy_up',
      'copy_content', 'due_reminders', 'unused_accounts'])
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;
