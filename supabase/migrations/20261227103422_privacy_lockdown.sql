-- 1. Stop the website's visitors and users from fetching the master key.
revoke execute on function public.supabase_service_role_key() from public, anon, authenticated;

-- 2. Stop them from deleting accounts directly. Server code using the service role still can.
revoke execute on function public.delete_auth_user(uuid) from public, anon, authenticated;
grant execute on function public.delete_auth_user(uuid) to service_role;

-- 3. Stop users from changing their own role to admin.
revoke update on public."user" from anon, authenticated;
grant update (user_email, user_name, user_image, "isProfile_set", updated_at)
  on public."user" to authenticated;

-- 4. Close the activity log to the public.
drop policy "Public read access for activities" on public.activities;
drop policy "Public insert access for activities" on public.activities;
drop policy "Public update access for activities" on public.activities;
drop policy "Public delete access for activities" on public.activities;
create policy "Admin can view activities" on public.activities
  for select to authenticated using ((select public.is_admin()));
create policy "Users can log their own activities" on public.activities
  for insert to authenticated with check (user_id = (select auth.uid()));

