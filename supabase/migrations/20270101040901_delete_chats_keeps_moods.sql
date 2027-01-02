-- Deleting all chats used to delete every mood too, though the question before it says that moods stay.
-- Only the server can call this function, as before.
create or replace function public.delete_all_chats(p_user uuid) returns void
language sql set search_path to '' as $$
  delete from public.chatsession where studentid = (select studentid from public.students where "userID" = p_user);
$$;
