import type { SupabaseClient } from "jsr:@supabase/supabase-js@2.121.0";
import { type Caller, HttpError, readId } from "./http.ts";

/** Returns the chat's id if the chat belongs to the caller. */
export const requireOwnChat = async (
  db: SupabaseClient,
  caller: Caller,
  value: unknown,
): Promise<string> => {
  const chatId = readId(value, "Chat");
  const { data, error } = await db
    .from("chatsession")
    .select("chatid")
    .eq("chatid", chatId)
    .eq("studentid", caller.studentId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, "Chat not found");
  return chatId;
};
