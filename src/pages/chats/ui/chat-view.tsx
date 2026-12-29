import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import type { Chat, Message } from "@contract/api.ts";
import {
  type Finished,
  MessageBox,
  Messages,
  MiraBubble,
  MyBubble,
  useNewestInView,
  useTalk,
} from "@/features/chat-messages";
import { Pip } from "@/features/companion";
import { HelpButton } from "@/features/get-help";
import { useServer } from "@/shared/api";
import { chatPath } from "@/shared/config";
import { defineTexts } from "@/shared/i18n";
import { Button, Failure, Loading, Text, Title } from "@/shared/ui";
import { useChatCache } from "../model/chat-cache";
import { useChatName } from "./chat-list";
import { ChatOptions } from "./chat-options";
import styles from "./chat-view.module.css";
import { MessageTools } from "./message-tools";

const useTexts = defineTexts("chat-view", {
  en: {
    newChat: "New chat",
    chat: "Chat",
    allChats: "All chats",
    hello: "What's on your mind? Big or small, you can start anywhere.",
    robot: "Mira is a chatbot and can get things wrong. It isn't a counsellor.",
  },
  ms: {
    newChat: "Sembang baharu",
    chat: "Sembang",
    allChats: "Semua sembang",
    hello: "Apa yang anda fikirkan? Besar atau kecil, anda boleh mula di mana-mana.",
    robot: "Mira ialah chatbot dan boleh tersilap. Mira bukan kaunselor.",
  },
});

/** Mira's reply with the helplines always names 999. After it, Pip sits still. */
const isHelp = (message?: Message): boolean => message?.from === "mira" && /\b999\b/.test(message.text);

const toMessages = ({ message, reply, messageId }: Finished): Message[] => {
  const plain = { at: new Date().toISOString(), helpful: null, reported: false, savedId: null };
  return [
    { id: crypto.randomUUID(), from: "me", text: message, ...plain },
    { id: messageId ?? "", from: "mira", text: reply, ...plain },
  ];
};

type Props = {
  /** Empty for a new chat. */
  chatId: string | null;
  onAllChats: () => void;
};
type FromToday = { message: string; clientId: string } | null;

const NewOrOld = ({ chatId, chat, old, onAllChats }: Props & { chat?: Chat; old: Message[] }) => {
  const t = useTexts();
  const nameOf = useChatName();
  const navigate = useNavigate();
  const fromToday = useLocation().state as FromToday;
  const cache = useChatCache();
  // Only when the server couldn't save, for example help shown while the database is down.
  const [unsaved, setUnsaved] = useState<Message[]>([]);
  const opened = useRef(chatId);
  const isHere = useRef(true);

  useEffect(() => {
    isHere.current = true;
    return () => {
      isHere.current = false;
    };
  }, []);

  const extras = useCallback(() => (opened.current ? { chatId: opened.current } : {}), []);
  const onChat = useCallback((event: { chat: Chat }) => {
    opened.current = event.chat.id;
  }, []);
  const onDone = useCallback(
    (done: Finished) => {
      const messages = toMessages(done);
      const saved = opened.current;
      if (!saved) {
        setUnsaved((before) => [...before, ...messages]);
        return;
      }
      cache.change(saved, (before) => [...before, ...messages]);
      void cache.refreshList();
      if (saved !== chatId && isHere.current) void navigate(chatPath(saved), { replace: true });
    },
    [cache, chatId, navigate],
  );
  const talk = useTalk({ extras, onChat, onDone });
  const { send } = talk;

  // The first message was written on Today. Its number keeps a reload from sending it twice.
  useEffect(() => {
    if (!chatId && fromToday?.message) void send(fromToday.message, fromToday.clientId);
  }, [chatId, fromToday, send]);

  // A failed first message leaves no chat behind, so the next try starts a new one.
  useEffect(() => {
    if (talk.failure) opened.current = chatId;
  }, [talk.failure, chatId]);

  const messages = [...old, ...unsaved];
  useNewestInView(chatId ?? "new", messages.length + (talk.now ? 1 : 0), talk.now?.reply.length ?? 0);

  return (
    <main className={styles.talk}>
      <div className={styles.head}>
        <Title className={styles.title}>{chat ? nameOf(chat) : t(chatId ? "chat" : "newChat")}</Title>
        <div className={styles.options}>
          <span className={styles.all}>
            <Button variant="plain" onClick={onAllChats}>
              {t("allChats")}
            </Button>
          </span>
          {chat && <ChatOptions chat={chat} name={nameOf(chat)} />}
        </div>
      </div>
      <Messages isBusy={talk.now !== null}>
        {!messages.length && !talk.now && <MiraBubble text={t("hello")} />}
        {messages.map((message, index) =>
          message.from === "me" ? (
            <MyBubble key={index} text={message.text} />
          ) : (
            <div key={index}>
              <MiraBubble text={message.text} />
              {chatId && message.id && <MessageTools chatId={chatId} message={message} />}
            </div>
          ),
        )}
        {talk.now && (
          <>
            <MyBubble text={talk.now.message} />
            <MiraBubble text={talk.now.reply} isWriting />
          </>
        )}
      </Messages>
      <MessageBox
        value={talk.draft}
        onChange={talk.setDraft}
        onSend={(text) => void send(text)}
        isBusy={talk.now !== null}
        failure={talk.failure}
        help={<HelpButton />}
        onTop={<Pip place="free" isQuiet={isHelp(messages.at(-1))} />}
      />
      <Text look="small">{t("robot")}</Text>
    </main>
  );
};

const OldChat = ({ chatId, onAllChats }: { chatId: string; onAllChats: () => void }) => {
  const messages = useServer("chats", "read", { chatId });
  const { data: chats } = useServer("chats", "list", {});
  if (messages.data) {
    const chat = chats?.find((each) => each.id === chatId);
    return <NewOrOld chatId={chatId} chat={chat} old={messages.data} onAllChats={onAllChats} />;
  }
  return (
    <main className={styles.talk}>
      {messages.error ? <Failure error={messages.error} onRetry={() => void messages.refetch()} /> : <Loading />}
    </main>
  );
};

export const ChatView = ({ chatId, onAllChats }: Props) =>
  chatId ? (
    <OldChat chatId={chatId} onAllChats={onAllChats} />
  ) : (
    <NewOrOld chatId={null} old={[]} onAllChats={onAllChats} />
  );
