import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import type { Message } from "@contract/api.ts";
import { serverQuery } from "@/shared/api";

/** Changes what the page already holds, so nothing has to load again after a small change. */
export const useChatCache = () => {
  const client = useQueryClient();
  const change = useCallback(
    (chatId: string, update: (messages: Message[]) => Message[]) => {
      const { queryKey } = serverQuery("chats", "read", { chatId });
      client.setQueryData<Message[]>(queryKey, (messages) => update(messages ?? []));
    },
    [client],
  );
  const changeMessage = useCallback(
    (chatId: string, messageId: string, next: Partial<Message>) =>
      change(chatId, (messages) =>
        messages.map((message) => (message.id === messageId ? { ...message, ...next } : message)),
      ),
    [change],
  );
  const refreshList = useCallback(
    () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ["chats", "list"] }),
        client.invalidateQueries({ queryKey: ["chats", "search"] }),
      ]),
    [client],
  );
  const forget = useCallback(
    (chatId: string) => client.removeQueries({ queryKey: serverQuery("chats", "read", { chatId }).queryKey }),
    [client],
  );
  return { change, changeMessage, refreshList, forget };
};
