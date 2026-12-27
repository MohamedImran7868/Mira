-- The key this returned is revoked, and nothing calls it.
drop function public.supabase_service_role_key();

-- Only super admins can invite admins, so admins can't change super_admin themselves.
revoke update on public.admin from anon, authenticated;
grant update (admin_contact, updated_at) on public.admin to authenticated;
