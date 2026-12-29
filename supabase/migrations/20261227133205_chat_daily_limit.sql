-- Counts each user's chat messages per day. Deleting chats doesn't reset it.
create table public.chat_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  messages integer not null default 0,
  primary key (user_id, day)
);

-- No policies, so only the chat function (service role) can reach it.
alter table public.chat_usage enable row level security;
revoke all on public.chat_usage from anon, authenticated;

-- Counts one message and returns true, or returns false if the day is used up.
-- Days change at midnight in Malaysia.
create function public.use_chat_turn(p_user_id uuid, p_limit integer)
returns boolean
language sql
set search_path = ''
as $$
  with counted as (
    insert into public.chat_usage as u (user_id, day, messages)
    values (p_user_id, (now() at time zone 'Asia/Kuala_Lumpur')::date, 1)
    on conflict (user_id, day) do update
      set messages = u.messages + 1
      where u.messages < p_limit
    returning 1
  )
  select exists (select 1 from counted);
$$;

revoke execute on function public.use_chat_turn(uuid, integer) from public, anon, authenticated;
grant execute on function public.use_chat_turn(uuid, integer) to service_role;
