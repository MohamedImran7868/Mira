-- Mira is for everyone aged 18 or older, so the database stops calling a user account a student.
-- Only names change. Every account, chat and message stays as it is.
-- The server functions must be deployed right after this, because they use the new names.
alter type public.user_role rename value 'student' to 'user';

alter table public.students rename to user_accounts;
alter table public.user_accounts rename column studentid to user_account_id;
alter table public.chatsession rename column studentid to user_account_id;

alter table public.user_accounts rename constraint students_pkey to user_accounts_pkey;
alter table public.user_accounts rename constraint "students_userID_fkey" to "user_accounts_userID_fkey";
alter table public.chatsession rename constraint chatsession_studentid_fkey to chatsession_user_account_id_fkey;
alter index public.students_user rename to user_accounts_user;
alter trigger update_student_timestamp on public.user_accounts rename to update_user_account_timestamp;

-- ---------- functions that used the old names ----------
-- Only the server can call these, as before.
create or replace function public.create_profile(
  p_user uuid, p_name text, p_email text, p_language text, p_version text, p_guess_mood boolean, p_preferences jsonb
) returns void language plpgsql set search_path to '' as $$
begin
  insert into public."user" ("userID", user_name, user_email, role, "isProfile_set")
  values (p_user, p_name, p_email, 'user', 'set');
  insert into public.user_accounts ("userID", status) values (p_user, 'active');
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

create or replace function public.delete_all_chats(p_user uuid) returns void
language sql set search_path to '' as $$
  delete from public.chatsession
  where user_account_id = (select user_account_id from public.user_accounts where "userID" = p_user);
$$;

create or replace function public.search_chats(p_user uuid, p_words text)
returns table (chat_id uuid, name text, last_message_at timestamptz, found text)
language sql stable set search_path to '' as $$
  select c.chatid, c.chat_name, c.last_message_at, hit.message_content
  from public.chatsession c
  join public.user_accounts a on a.user_account_id = c.user_account_id and a."userID" = p_user
  left join lateral (
    select m.message_content from public.message m
    where m.chatid = c.chatid and strpos(lower(m.message_content), lower(p_words)) > 0
    order by m.message_timestamp desc limit 1
  ) hit on true
  where hit.message_content is not null or strpos(lower(c.chat_name), lower(p_words)) > 0
  order by c.last_message_at desc
  limit 50;
$$;

create or replace function public.dashboard_numbers(p_days integer) returns jsonb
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
    from public."user" where role = 'user'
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

create or replace function public.weekly_numbers() returns jsonb
language sql stable set search_path to '' as $$
  with weeks as (
    select w, public.malaysia_day() - (11 - w) * 7 as last_day from generate_series(0, 11) w
  )
  select jsonb_build_object(
    'newUsers', (select jsonb_agg((
      select count(*) from public."user" u
      where u.role = 'user' and public.malaysia_day(u.created_at) between last_day - 6 and last_day) order by w) from weeks),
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
    'users', (select count(*) from public."user" where role = 'user'),
    'chattedThisWeek', (
      select count(distinct user_id) from public.chat_usage where messages > 0 and day > public.malaysia_day() - 7)
  );
$$;

create or replace function public.unused_accounts(p_warned boolean) returns table (user_id uuid, email text)
language sql stable security definer set search_path to '' as $$
  select u."userID", u.user_email::text
  from public."user" u join auth.users a on a.id = u."userID"
  where u.role = 'user'
    and greatest(a.last_sign_in_at, a.created_at,
      (select max(c.day)::timestamptz from public.chat_usage c where c.user_id = u."userID")) < now() - interval '2 years'
    and case when p_warned then u.unused_warned_at < now() - interval '30 days' else u.unused_warned_at is null end;
$$;

-- ---------- left from the first version ----------
-- after-launch/close_old_ways.sql removes these. Until then, the old rules and the old daily count must not fail.
create or replace function public.is_student() returns boolean language plpgsql security definer as $$
begin
  return exists (select 1 from public."user" where "userID" = auth.uid() and role = 'user');
end;
$$;

create or replace function public.get_student_id() returns uuid language plpgsql security definer as $$
begin
  return (select user_account_id from public.user_accounts where "userID" = auth.uid());
end;
$$;

create or replace function public.update_daily_statistics() returns void language plpgsql as $$
begin
  insert into public.statistics_history (date, user_count, feedback_count, resource_count, student_count)
  values (
    current_date,
    (select count(*) from public."user"),
    (select count(*) from public.feedback),
    (select count(*) from public.resources),
    (select count(*) from public.user_accounts)
  )
  on conflict (date) do update set
    user_count = excluded.user_count,
    feedback_count = excluded.feedback_count,
    resource_count = excluded.resource_count,
    student_count = excluded.student_count;
end;
$$;
