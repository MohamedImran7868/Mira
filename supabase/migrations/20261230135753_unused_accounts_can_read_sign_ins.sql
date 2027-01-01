-- The last sign-in is in Supabase's own table, which the server's role may not read directly.
-- Only the server can call this function, as before.
alter function public.unused_accounts(boolean) security definer;
