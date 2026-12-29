-- Step 1 of the revamp: new tables and columns only. The site from before the revamp ignores them.
-- Way back: supabase/rollback/revamp.sql

-- ---------- existing tables ----------
drop trigger if exists hash_user_password on public."user";
drop trigger if exists trigger_keep_latest_five on public.statistics_history;
-- This one updated the table it watches, so it called itself until every new invitation failed.
drop trigger if exists trigger_clean_expired_invitations on public.invitations;

alter table public."user"
  alter column user_email type varchar(254),
  add column if not exists unused_warned_at timestamptz;

alter table public.students alter column id drop not null;

alter table public.admin
  add column areas text[] not null default '{users,feedback,resources,health}',
  add constraint admin_areas_known check (areas <@ '{users,feedback,resources,health}'::text[]),
  add constraint admin_user_once unique ("userID");

alter table public.chatsession add column last_message_at timestamptz not null default now();
-- Without the triggers, so every chat keeps the time it was really last changed.
alter table public.chatsession disable trigger user;
update public.chatsession c
set last_message_at = coalesce(
  (select max(m.message_timestamp) from public.message m where m.chatid = c.chatid), c.created_at);
alter table public.chatsession enable trigger user;

alter table public.message
  add column emotion text,
  add column client_id uuid,
  add column helpful smallint check (helpful in (-1, 1)),
  add column reported boolean not null default false,
  -- A client id is what makes "Try again" safe: the same message can't be stored twice.
  add constraint message_client_once unique (chatid, client_id);

alter table public.feedback
  add column topics text[] not null default '{}',
  add column status text not null default 'new' check (status in ('new', 'read', 'done')),
  add column strong_words boolean not null default false,
  add column reply text,
  add column replied_by text,
  add column replied_at timestamptz,
  add column reply_seen_at timestamptz;

-- Removing an admin used to erase their activity log and invitations.
alter table public.activities
  add column actor_name text,
  drop constraint activities_user_id_fkey1,
  add constraint activities_user_id_fkey foreign key (user_id) references auth.users (id) on delete set null;
update public.activities a set actor_name = u.user_name from public."user" u where u."userID" = a.user_id;

alter table public.invitations
  alter column invited_by drop not null,
  add column invited_by_name text,
  add column areas text[] not null default '{users,feedback,resources,health}',
  add column token_hash text unique,
  drop constraint invitations_invited_by_fkey,
  drop constraint invitations_user_id_fkey,
  add constraint invitations_invited_by_fkey foreign key (invited_by) references auth.users (id) on delete set null,
  add constraint invitations_user_id_fkey foreign key (user_id) references auth.users (id) on delete set null;
update public.invitations i set invited_by_name = u.user_name from public."user" u where u."userID" = i.invited_by;

-- Contacts longer than 15 characters used to fail, and a resource vanished with the admin who added it.
alter table public.resources
  alter column resource_contact type varchar(200),
  alter column adminid drop not null,
  drop constraint resources_adminid_fkey,
  add constraint resources_adminid_fkey foreign key (adminid) references public.admin (adminid) on delete set null;

create index chatsession_owner on public.chatsession (studentid, last_message_at desc);
create index message_chat on public.message (chatid, message_timestamp);
create index message_day on public.message (message_timestamp);
create index feedback_writer on public.feedback ("user_Id");
create index feedback_day on public.feedback (created_at desc);
create index resources_admin on public.resources (adminid);
create index students_user on public.students ("userID");
create index user_joined on public."user" (role, created_at desc);
create index invitations_inviter on public.invitations (invited_by);
create index invitations_user on public.invitations (user_id);
create index activities_user on public.activities (user_id);

-- ---------- what belongs to one person ----------
create table public.preferences (
  user_id uuid primary key references public."user" ("userID") on delete cascade,
  look text not null default 'device' check (look in ('day', 'night', 'device')),
  language text not null default 'en' check (language in ('en', 'ms')),
  pip boolean not null default true,
  effects boolean, -- empty until the person chooses, so a festival can start them
  scene_moving boolean not null default true,
  reply_style text not null default 'listen' check (reply_style in ('listen', 'ideas')),
  reply_length text not null default 'short' check (reply_length in ('short', 'long')),
  guess_mood boolean not null default false,
  count_me boolean not null default true,
  quick_exit text not null default 'weather' check (quick_exit in ('weather', 'news', 'search')),
  updated_at timestamptz not null default now()
);

create table public.consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references public."user" ("userID") on delete cascade,
  kind text not null check (kind in ('terms', 'privacy', 'moods')),
  version text not null,
  language text not null check (language in ('en', 'ms')),
  agreed boolean not null default true,
  created_at timestamptz not null default now()
);
create index consents_owner on public.consents (user_id, kind, created_at desc);

create table public.moods (
  user_id uuid not null references public."user" ("userID") on delete cascade,
  day date not null,
  mood smallint not null check (mood between 1 and 5),
  source text not null check (source in ('tap', 'guess')),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);
create index moods_day on public.moods (day);

create table public.support_cards (
  user_id uuid primary key references public."user" ("userID") on delete cascade,
  helps text[] not null default '{}',
  avoid text[] not null default '{}',
  who text not null default '',
  phone text not null default '',
  note text not null default '',
  updated_at timestamptz not null default now()
);

create table public.journal_pages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public."user" ("userID") on delete cascade,
  day date not null,
  mood smallint check (mood between 1 and 5),
  body text not null check (char_length(body) <= 5000),
  created_at timestamptz not null default now()
);
create index journal_owner on public.journal_pages (user_id, created_at desc);

create table public.saved_replies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public."user" ("userID") on delete cascade,
  message_id uuid references public.message (messageid) on delete set null,
  body text not null, -- a copy, so it stays when the chat is deleted
  chat_name text not null default '',
  created_at timestamptz not null default now(),
  constraint saved_once unique (user_id, message_id)
);
create index saved_owner on public.saved_replies (user_id, created_at desc);
create index saved_message on public.saved_replies (message_id);

create table public.reminders (
  user_id uuid primary key references public."user" ("userID") on delete cascade,
  is_on boolean not null default false,
  at time not null default '21:00',
  days smallint[] not null default '{1,2,3,4,5}', -- 1 is Monday
  purpose text not null default 'mood' check (purpose in ('mood', 'journal', 'breathe')),
  last_sent_on date,
  updated_at timestamptz not null default now()
);
create index reminders_due on public.reminders (at) where is_on;

create table public.backup_codes (
  user_id uuid not null references public."user" ("userID") on delete cascade,
  code_hash text not null,
  used_at timestamptz,
  primary key (user_id, code_hash)
);

-- ---------- what admins look after ----------
create table public.reply_reports (
  id uuid primary key default gen_random_uuid(),
  reason text not null check (reason in ('harmful', 'wrong', 'misunderstood', 'cold')),
  body text not null, -- a copy of the one reply. No account is stored, on purpose.
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by text
);
create index reports_open on public.reply_reports (created_at desc) where reviewed_at is null;

create table public.helplines (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  about_en text not null default '',
  about_ms text not null default '',
  number text not null,
  whatsapp text not null default '',
  opens_minute smallint not null default 0 check (opens_minute between 0 and 1439),
  closes_minute smallint not null default 1440 check (closes_minute between 1 and 1440),
  position smallint not null default 0,
  checked_on date not null default current_date,
  checked_by text not null default ''
);

create table public.library_items (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('article', 'audio', 'exercise', 'guide', 'helpline')),
  topics text[] not null default '{}' check (topics <@ '{calm,sleep,family,friend}'::text[]),
  contact text not null default '',
  title_en text not null default '',
  body_en text not null default '',
  live_en boolean not null default false,
  title_ms text not null default '',
  body_ms text not null default '',
  live_ms boolean not null default false,
  added_by text not null default '', -- a name, so the entry outlives the account
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by text
);
create index library_newest on public.library_items (created_at desc) where deleted_at is null;

create table public.library_opens (
  item_id uuid not null references public.library_items (id) on delete cascade,
  day date not null,
  opens integer not null default 0,
  primary key (item_id, day)
);

create table public.chat_starters (
  id uuid primary key default gen_random_uuid(),
  text_en text not null,
  text_ms text not null,
  created_at timestamptz not null default now()
);

create table public.settings (
  only_row boolean primary key default true check (only_row),
  guests_on boolean not null default true,
  guest_daily integer not null default 10 check (guest_daily between 1 and 100),
  user_daily integer not null default 40 check (user_daily between 1 and 200),
  guest_pool integer not null default 200 check (guest_pool between 0 and 600),
  paused boolean not null default false,
  festive_on boolean not null default true,
  notice_en text not null default '',
  notice_ms text not null default '',
  protected_until timestamptz,
  updated_at timestamptz not null default now()
);
insert into public.settings default values;

create table public.festive_days (
  kind text not null check (kind in ('cny', 'fitri', 'adha', 'deepavali', 'christmas')),
  day date not null,
  checked_at timestamptz not null default now(),
  primary key (kind, day)
);

-- ---------- counts, never contents ----------
create table public.daily_totals (
  day date primary key,
  chats integer not null default 0,
  guest_chats integer not null default 0,
  helpful integer not null default 0,
  unhelpful integer not null default 0,
  crisis_replies integer not null default 0
);

create table public.hourly_messages (
  day date not null,
  hour smallint not null check (hour between 0 and 23),
  users integer not null default 0,
  guests integer not null default 0,
  primary key (day, hour)
);

create table public.guest_usage (
  connection text not null, -- a scrambled code, deleted after a day
  day date not null,
  messages integer not null default 0,
  primary key (connection, day)
);

create table public.rate_hits (
  key text not null, -- scrambled too
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (key, window_start)
);
create index rate_hits_old on public.rate_hits (window_start);

-- ---------- health and security ----------
create table public.health_checks (
  id bigint generated always as identity primary key,
  part text not null check (part in ('website', 'sign_in', 'database', 'ai', 'email')),
  status text not null check (status in ('working', 'slow', 'down', 'not_set_up')),
  took_ms integer,
  checked_at timestamptz not null default now()
);
create index health_recent on public.health_checks (checked_at desc, part);

create table public.reply_times (
  id bigint generated always as identity primary key,
  took_ms integer not null,
  created_at timestamptz not null default now()
);
create index reply_times_recent on public.reply_times (created_at desc);

create table public.security_events (
  id bigint generated always as identity primary key,
  kind text not null check (kind in (
    'password_guessing', 'too_many_requests', 'robot', 'database_trick', 'script', 'no_permission', 'harmful_file'
  )),
  outcome text not null check (outcome in ('stopped', 'slowed', 'refused', 'blocked', 'shown_as_text')),
  account_email text,
  address text not null,
  place text not null default '', -- which function, never what was typed
  hits integer not null default 1,
  created_at timestamptz not null default now(),
  last_at timestamptz not null default now()
);
create index security_recent on public.security_events (last_at desc);

create table public.blocked_addresses (
  address text primary key,
  blocked_by text not null,
  blocked_until timestamptz not null
);

create table public.content_copies (
  id bigint generated always as identity primary key,
  content jsonb not null,
  created_at timestamptz not null default now()
);

-- Only the server functions touch these tables, and they use the service role.
do $$
declare t text;
begin
  foreach t in array array[
    'preferences', 'consents', 'moods', 'support_cards', 'journal_pages', 'saved_replies', 'reminders', 'backup_codes',
    'reply_reports', 'helplines', 'library_items', 'library_opens', 'chat_starters', 'settings', 'festive_days',
    'daily_totals', 'hourly_messages', 'guest_usage', 'rate_hits',
    'health_checks', 'reply_times', 'security_events', 'blocked_addresses', 'content_copies'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end;
$$;

-- ---------- first contents ----------
insert into public.helplines (name, about_en, about_ms, number, whatsapp, opens_minute, closes_minute, position, checked_on, checked_by) values
  ('Befrienders KL', 'Someone to listen, in confidence.', 'Ada orang yang sudi mendengar, secara sulit.', '03-7627 2929', '', 0, 1440, 1, '2026-12-28', 'Mira'),
  ('Talian Kasih', 'Family, safety and welfare worries.', 'Soal keluarga, keselamatan dan kebajikan.', '15999', '019-261 5999', 0, 1440, 2, '2026-12-28', 'Mira'),
  ('Talian HEAL', 'Mental health support from the Ministry of Health.', 'Sokongan kesihatan mental daripada Kementerian Kesihatan.', '15555', '', 480, 1440, 3, '2026-12-28', 'Mira');

insert into public.chat_starters (text_en, text_ms) values
  ('I can''t sleep', 'Saya tak boleh tidur'),
  ('Bad day at work', 'Hari yang teruk di tempat kerja'),
  ('I just want to vent', 'Saya cuma nak meluah');

-- Malaysia's 2027 holiday list. The daily job corrects these when the calendar changes.
insert into public.festive_days (kind, day) values
  ('christmas', '2026-12-25'), ('cny', '2027-02-06'), ('fitri', '2027-03-10'), ('adha', '2027-05-17'),
  ('deepavali', '2027-10-28'), ('christmas', '2027-12-25');
