-- Takes the three revamp migrations back out. Everything written to the new tables is lost, so copy them first.
-- It can't undo after-launch/close_old_ways.sql. For that, restore the database copy made before step 1.
select cron.unschedule(jobname) from cron.job where jobname like 'mira-%';

do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname = any (array[
      'run_job', 'allow_hit', 'count_message', 'count_total', 'count_open', 'take_guest_turn', 'give_turn_back', 'create_profile',
      'accept_invitation', 'change_super_admin', 'remove_admin', 'save_mood', 'delete_all_chats', 'search_chats',
      'mood_totals', 'dashboard_numbers', 'weekly_numbers', 'crisis_replies_this_week', 'log_attack', 'tidy_up',
      'copy_content', 'due_reminders', 'unused_accounts', 'malaysia_day'])
  loop
    execute format('drop function %s cascade', f);
  end loop;
end;
$$;

drop table if exists
  public.preferences, public.consents, public.moods, public.support_cards, public.journal_pages, public.saved_replies,
  public.reminders, public.backup_codes, public.reply_reports, public.helplines, public.library_opens,
  public.library_items, public.chat_starters, public.settings, public.festive_days, public.daily_totals,
  public.hourly_messages, public.guest_usage, public.rate_hits, public.health_checks, public.reply_times,
  public.security_events, public.blocked_addresses, public.content_copies;

alter table public."user" drop column unused_warned_at;
alter table public.admin drop constraint admin_user_once, drop column areas;
alter table public.chatsession drop column last_message_at;
alter table public.message drop constraint message_client_once, drop column emotion, drop column client_id,
  drop column helpful, drop column reported;
alter table public.feedback drop column topics, drop column status, drop column strong_words, drop column reply,
  drop column replied_by, drop column replied_at, drop column reply_seen_at;
alter table public.activities drop column actor_name;
alter table public.invitations drop column invited_by_name, drop column areas, drop column token_hash;
drop index if exists public.message_chat, public.message_day, public.feedback_writer, public.feedback_day,
  public.resources_admin, public.user_accounts_user, public.user_joined, public.invitations_inviter,
  public.invitations_user, public.activities_user;

-- The names that 20270102070000_students_become_users.sql changed.
alter type public.user_role rename value 'user' to 'student';
alter table public.user_accounts rename column user_account_id to studentid;
alter table public.user_accounts rename to students;
alter table public.chatsession rename column user_account_id to studentid;
-- Then put is_student(), get_student_id() and update_daily_statistics() back from 20250401000000_baseline.sql.
