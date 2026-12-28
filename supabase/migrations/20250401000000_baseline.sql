-- The database as it stood before the December 2026 changes, taken from the live structure.
-- It replaces src/Database/Create.sql, which could no longer rebuild it.
-- The live project already has all of this, so never run this file there.

create extension if not exists "uuid-ossp" with schema extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create type public."Profile Set" as enum ('set', 'not set');
create type public.account_status as enum ('active', 'pending', 'deleted');
create type public.feedback_type as enum ('general', 'bug', 'feature', 'improvement', 'response');
create type public.resource_type as enum ('association', 'consultant');
create type public.sender_type as enum ('human', 'bot');
create type public.super_admin as enum ('yes', 'no');
create type public.user_role as enum ('admin', 'student');

create table public."user" (
  "userID" uuid primary key references auth.users (id) on delete cascade,
  user_name text,
  user_email varchar(50) not null unique,
  user_image varchar not null default 'Default_pfp.jpg',
  role public.user_role not null,
  "isProfile_set" public."Profile Set" not null default 'set',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.admin (
  adminid uuid primary key default extensions.uuid_generate_v4(),
  "userID" uuid not null references auth.users (id) on delete cascade,
  admin_contact text,
  super_admin public.super_admin default 'no',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint "admin_userID_fkey1" foreign key ("userID") references public."user" ("userID") on delete cascade
);

create table public.students (
  studentid uuid primary key default extensions.uuid_generate_v4(),
  "userID" uuid not null references public."user" ("userID") on delete cascade,
  id text not null,
  status public.account_status not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.chatsession (
  chatid uuid primary key default extensions.uuid_generate_v4(),
  studentid uuid not null references public.students (studentid) on delete cascade,
  chat_name text default 'New Chat',
  start_date timestamptz not null default now(),
  end_date timestamptz,
  chatduration interval,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.message (
  messageid uuid primary key default extensions.uuid_generate_v4(),
  chatid uuid not null references public.chatsession (chatid) on delete cascade,
  sender public.sender_type not null,
  message_content text not null,
  message_timestamp timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.feedback (
  feedback_id uuid primary key default extensions.uuid_generate_v4(),
  "user_Id" uuid not null references public.students (studentid) on delete cascade,
  feedback_title varchar,
  feedback_category public.feedback_type not null,
  feedback_rating smallint default 1,
  feedback_message text not null,
  feedback_by text not null,
  timestamp timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.resources (
  resourceid uuid primary key default extensions.uuid_generate_v4(),
  adminid uuid not null references public.admin (adminid) on delete cascade,
  resource_type public.resource_type not null,
  resource_name text not null,
  resource_details text not null,
  resource_contact varchar(15) not null,
  resource_time text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.activities (
  id serial primary key,
  user_id uuid constraint activities_user_id_fkey1 references auth.users (id) on delete cascade,
  action_type text not null,
  entity_type text not null,
  entity_id text,
  entity_name text,
  message text not null,
  created_at timestamptz default now()
);
create index idx_activities_created_at on public.activities (created_at);

create table public.invitations (
  id uuid primary key default extensions.uuid_generate_v4(),
  email varchar(255) not null,
  invited_by uuid not null references auth.users (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade,
  status varchar(20) not null default 'sent',
  sent_at timestamptz not null default now(),
  accepted_at timestamptz,
  expires_at timestamptz not null default now() + interval '24 hours'
);
create index idx_invitations_email on public.invitations (email);
create index idx_invitations_status on public.invitations (status);

create table public.statistics_history (
  id serial primary key,
  date date not null default current_date unique,
  user_count integer not null,
  feedback_count integer not null,
  resource_count integer not null,
  student_count integer not null
);

alter table public."user" enable row level security;
alter table public.admin enable row level security;
alter table public.students enable row level security;
alter table public.chatsession enable row level security;
alter table public.message enable row level security;
alter table public.feedback enable row level security;
alter table public.resources enable row level security;
alter table public.activities enable row level security;
alter table public.invitations enable row level security;
alter table public.statistics_history enable row level security;

grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;

create function public.is_admin() returns boolean language plpgsql security definer as $$
begin
  return exists (select 1 from "user" where "userID" = auth.uid() and role = 'admin');
end;
$$;

create function public.is_student() returns boolean language plpgsql security definer as $$
begin
  return exists (select 1 from "user" where "userID" = auth.uid() and role = 'student');
end;
$$;

create function public.get_admin_id() returns uuid language plpgsql security definer as $$
begin
  return (select adminid from admin where "userID" = auth.uid());
end;
$$;

create function public.get_student_id() returns uuid language plpgsql security definer as $$
begin
  return (select studentid from students where "userID" = auth.uid());
end;
$$;

create function public.delete_auth_user(user_id uuid) returns void language plpgsql security definer as $$
begin
  delete from auth.users where id = user_id;
end;
$$;

-- The next migration drops this one. The live version returned a key that has since been revoked.
create function public.supabase_service_role_key() returns text language sql as $$ select null::text $$;

create function public.supabase_url() returns text language sql as $$ select ''::text $$;

create function public.verify_user_password(email text, password text) returns boolean language plpgsql as $$
begin
  return false;
end;
$$;

create function public.hash_password() returns trigger language plpgsql as $$
begin
  return new;
end;
$$;

create function public.update_timestamp() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create function public.update_chat_duration() returns trigger language plpgsql as $$
begin
  if new.end_date is not null and old.end_date is distinct from new.end_date then
    new.chatduration = new.end_date - new.start_date;
  end if;
  return new;
end;
$$;

create function public.update_invitation_status() returns trigger language plpgsql as $$
begin
  if new."isProfile_set" = 'set' and old."isProfile_set" = 'not set' then
    update public.invitations
    set status = 'registered', accepted_at = now()
    where user_id = new."userID" and status = 'sent';
  end if;
  return new;
end;
$$;

create function public.clean_expired_invitations() returns trigger language plpgsql security definer as $$
begin
  update public.invitations set status = 'expired' where status = 'sent' and expires_at < now();
  return null;
end;
$$;

create function public.cleanup_expired_invitations() returns void language plpgsql as $$
begin
  perform public.delete_auth_user(inv.user_id)
  from public.invitations inv
  where inv.status = 'sent' and inv.expires_at < now();
end;
$$;

create function public.keep_latest_five_rows() returns trigger language plpgsql as $$
begin
  delete from statistics_history
  where id not in (select id from statistics_history order by date desc limit 5);
  return new;
end;
$$;

create function public.update_daily_statistics() returns void language sql as $$
  insert into public.statistics_history (date, user_count, feedback_count, resource_count, student_count)
  select current_date,
    (select count(*) from public."user"),
    (select count(*) from public.feedback),
    (select count(*) from public.resources),
    (select count(*) from public.students)
  on conflict (date) do update set
    user_count = excluded.user_count,
    feedback_count = excluded.feedback_count,
    resource_count = excluded.resource_count,
    student_count = excluded.student_count;
$$;

create trigger hash_user_password before insert or update on public."user"
  for each row execute function public.hash_password();
create trigger trigger_update_invitation_status after update on public."user"
  for each row execute function public.update_invitation_status();
create trigger update_admin_timestamp before update on public.admin
  for each row execute function public.update_timestamp();
create trigger update_student_timestamp before update on public.students
  for each row execute function public.update_timestamp();
create trigger calculate_chat_duration before update on public.chatsession
  for each row execute function public.update_chat_duration();
create trigger update_chat_session_timestamp before update on public.chatsession
  for each row execute function public.update_timestamp();
create trigger update_resources_timestamp before update on public.resources
  for each row execute function public.update_timestamp();
create trigger trigger_clean_expired_invitations after insert or update on public.invitations
  for each statement execute function public.clean_expired_invitations();
create trigger trigger_keep_latest_five after insert on public.statistics_history
  for each row execute function public.keep_latest_five_rows();

create policy "Admin can update all admin profiles" on public.admin for update using (public.is_admin());
create policy "Admin can view all admin profiles" on public.admin for select using (public.is_admin());
create policy "Admins can update their own profile" on public.admin for update using ("userID" = auth.uid());
create policy "Admins can view their own profile" on public.admin for select using ("userID" = auth.uid());

create policy "Public read access for activities" on public.activities for select using (true);
create policy "Public insert access for activities" on public.activities for insert with check (true);
create policy "Public update access for activities" on public.activities for update using (true);
create policy "Public delete access for activities" on public.activities for delete using (true);

create policy "Admin can view all chat sessions" on public.chatsession for select using (public.is_admin());
create policy "Students can create chat sessions" on public.chatsession for insert with check (studentid = public.get_student_id());
create policy "Students can delete their own chat sessions" on public.chatsession for delete using (studentid = public.get_student_id());
create policy "Students can update their own chat sessions" on public.chatsession for update using (studentid = public.get_student_id());
create policy "Students can view their own chat sessions" on public.chatsession for select using (studentid = public.get_student_id());

create policy "Admin can delete feedback" on public.feedback for delete using (public.is_admin());
create policy "Admin can update all feedback" on public.feedback for update using (public.is_admin());
create policy "Admin can view all feedback" on public.feedback for select using (public.is_admin());
create policy "Students can create feedback" on public.feedback for insert with check ("user_Id" = public.get_student_id());
create policy "Students can delete their feedback" on public.feedback for delete using ("user_Id" = public.get_student_id());
create policy "Students can update their feedback" on public.feedback for update using ("user_Id" = public.get_student_id());
create policy "Students can view their own feedback" on public.feedback for select using ("user_Id" = public.get_student_id());

create policy "Admin can create invitations" on public.invitations for insert with check (public.is_admin());
create policy "Admin can delete invitations" on public.invitations for delete using (public.is_admin());
create policy "Admin can update invitations" on public.invitations for update using (public.is_admin()) with check (public.is_admin());
create policy "Admin can view all invitations" on public.invitations for select using (public.is_admin());

create policy "Admin can view all messages" on public.message for select using (public.is_admin());
create policy "Students can create messages" on public.message for insert
  with check (chatid in (select chatid from public.chatsession where studentid = public.get_student_id()));
create policy "Students can delete their messages" on public.message for delete
  using (sender = 'human' and chatid in (select chatid from public.chatsession where studentid = public.get_student_id()));
create policy "Students can update their messages" on public.message for update
  using (sender = 'human' and chatid in (select chatid from public.chatsession where studentid = public.get_student_id()));
create policy "Students can view their messages" on public.message for select
  using (chatid in (select chatid from public.chatsession where studentid = public.get_student_id()));

create policy "Admin can create resources" on public.resources for insert with check (adminid = public.get_admin_id());
create policy "Admin can delete resources" on public.resources for delete using (public.is_admin());
create policy "Admin can update resources" on public.resources for update using (public.is_admin());
create policy "Admin can view all resources" on public.resources for select using (public.is_admin());
create policy "Students can view resources" on public.resources for select using (public.is_student());

create policy "Admin can create statistics" on public.statistics_history for insert with check (public.is_admin());
create policy "Admin can update statistics" on public.statistics_history for update using (public.is_admin());
create policy "Admin can view statistics" on public.statistics_history for select using (public.is_admin());

create policy "Admin can delete students" on public.students for delete using (public.is_admin());
create policy "Admin can update all students" on public.students for update using (public.is_admin());
create policy "Admin can view all students" on public.students for select using (public.is_admin());
create policy "Students can update their own profile" on public.students for update using ("userID" = auth.uid());
create policy "Students can view their own profile" on public.students for select using ("userID" = auth.uid());

create policy "Admin can update all users" on public."user" for update using (public.is_admin());
create policy "Admin can view all users" on public."user" for select using (public.is_admin());
create policy "Enable delete for admins on user" on public."user" for delete using (public.is_admin());
create policy "Users can update their own profile" on public."user" for update using ("userID" = auth.uid());
create policy "Users can view their own profile" on public."user" for select using ("userID" = auth.uid());

insert into storage.buckets (id, name, public) values ('profile-picture', 'profile-picture', true)
on conflict (id) do nothing;
create policy "Allow authenticated updates" on storage.objects for update to authenticated using (bucket_id = 'profile-picture');
create policy "Allow authenticated uploads" on storage.objects for insert to authenticated with check (bucket_id = 'profile-picture');
create policy "Allow public read access" on storage.objects for select using (bucket_id = 'profile-picture');
create policy "Allow users to delete their own files" on storage.objects for delete
  using (bucket_id = 'profile-picture' and auth.uid()::text = storage.filename(name));

select cron.schedule('update-daily-stats', '0 0 * * *', 'select public.update_daily_statistics()');
select cron.schedule('cleanup-expired-invitations', '0 * * * *', 'select public.cleanup_expired_invitations()');
