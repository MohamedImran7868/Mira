-- Step 5 of the revamp. Run this only when the new site is live and works, because the old site needs what it removes.
-- The site then reaches every table through the server functions and nothing else.
do $$
declare p record;
begin
  for p in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end;
$$;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;

-- Any signed-in person could replace anyone's picture. Uploads now go through the "me" function.
drop policy if exists "Allow authenticated updates" on storage.objects;
drop policy if exists "Allow authenticated uploads" on storage.objects;
drop policy if exists "Allow users to delete their own files" on storage.objects;

-- The old site watched these for changes.
do $$
declare t record;
begin
  for t in select tablename from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' loop
    execute format('alter publication supabase_realtime drop table public.%I', t.tablename);
  end loop;
end;
$$;

select cron.unschedule(jobid) from cron.job
where command ilike '%update_daily_statistics%' or command ilike '%cleanup_expired_invitations%';

drop trigger if exists trigger_update_invitation_status on public."user";
drop function if exists public.update_invitation_status();
drop function if exists public.clean_expired_invitations();
drop function if exists public.cleanup_expired_invitations();
drop function if exists public.update_daily_statistics();
drop function if exists public.keep_latest_five_rows();
drop function if exists public.hash_password();
drop function if exists public.verify_user_password(text, text);
drop function if exists public.supabase_url();
drop function if exists public.is_admin();
drop function if exists public.is_student();
drop function if exists public.get_admin_id();
drop function if exists public.get_student_id();
revoke execute on function public.update_timestamp() from public, anon, authenticated;
revoke execute on function public.update_chat_duration() from public, anon, authenticated;

-- Replaced by library_items and daily_totals.
drop table public.resources;
drop table public.statistics_history;
