-- The jobs that run by themselves. Each one calls the "jobs" server function with a secret kept in the vault.
-- Before launch, add two vault secrets: jobs_url (https://<ref>.supabase.co/functions/v1/jobs) and jobs_secret,
-- and set the same JOBS_SECRET for the functions. Until then the jobs do nothing.
create function public.run_job(p_job text) returns void
language plpgsql security definer set search_path to '' as $$
declare
  url text := (select decrypted_secret from vault.decrypted_secrets where name = 'jobs_url');
  secret text := (select decrypted_secret from vault.decrypted_secrets where name = 'jobs_secret');
begin
  if url is null or secret is null then return; end if;
  perform net.http_post(
    url := url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-jobs-secret', secret),
    body := jsonb_build_object('action', p_job),
    timeout_milliseconds := 60000
  );
end;
$$;
revoke execute on function public.run_job(text) from public, anon, authenticated;

select cron.schedule('mira-health', '*/5 * * * *', $$ select public.run_job('health') $$);
select cron.schedule('mira-reminders', '*/15 * * * *', $$ select public.run_job('reminders') $$);
select cron.schedule('mira-daily', '10 16 * * *', $$ select public.run_job('daily') $$); -- 12:10am in Malaysia
select cron.schedule('mira-weekly', '30 16 * * 0', $$ select public.run_job('weekly') $$);
select cron.schedule('mira-monthly', '0 17 1 * *', $$ select public.run_job('monthly') $$);
