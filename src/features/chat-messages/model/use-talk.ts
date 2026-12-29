import { useCallback, useRef, useState } from "react";
import type { TalkEvent, TalkInput } from "@contract/api.ts";
import { type AppError, toAppError } from "@/shared/errors";
import { useLanguage } from "@/shared/i18n";
import { talk } from "../api/talk";

export type Finished = Extract<TalkEvent, { type: "done" }> & { message: string; reply: string };

type Options = {
  /** What goes along with the message: the chat it belongs to, or the guest's earlier lines. */
  extras: () => Omit<TalkInput, "message" | "clientId" | "language">;
  onChat?: (event: Extract<TalkEvent, { type: "chat" }>) => void;
  onDone: (finished: Finished) => void;
};

/** One message at a time. While it runs, `now` holds the message and as much of the reply as has arrived. */
export const useTalk = ({ extras, onChat, onDone }: Options) => {
  const language = useLanguage();
  const [now, setNow] = useState<{ message: string; reply: string } | null>(null);
  const [failure, setFailure] = useState<AppError | null>(null);
  const [draft, setDraft] = useState("");
  // The same number on a second try, so the server never saves or counts a message twice.
  const lastTry = useRef<{ message: string; clientId: string } | null>(null);
  const isBusy = useRef(false);

  const send = useCallback(
    async (message: string, clientId?: string): Promise<void> => {
      if (isBusy.current || !message.trim()) return;
      isBusy.current = true;
      const again = lastTry.current?.message === message ? lastTry.current.clientId : undefined;
      const number = clientId ?? again ?? crypto.randomUUID();
      lastTry.current = { message, clientId: number };
      setFailure(null);
      setDraft("");
      let reply = "";
      setNow({ message, reply });
      try {
        await talk({ ...extras(), message, clientId: number, language }, (event) => {
          if (event.type === "chat") onChat?.(event);
          if (event.type === "text") {
            reply += event.text;
            setNow({ message, reply });
          }
          if (event.type === "done") {
            lastTry.current = null;
            // Together with onDone, or the reply shows twice until the connection closes.
            setNow(null);
            onDone({ ...event, message, reply });
          }
        });
      } catch (error) {
        // The words go back into the box, so nobody has to write them twice.
        setDraft(message);
        setFailure(toAppError(error));
      } finally {
        setNow(null);
        isBusy.current = false;
      }
    },
    [extras, language, onChat, onDone],
  );

  return { now, failure, draft, setDraft, send };
};
