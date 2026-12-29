import { useCallback, useState } from "react";
import { Link } from "react-router";
import type { Chat, FoundChat } from "@contract/api.ts";
import { useServer } from "@/shared/api";
import { chatPath } from "@/shared/config";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { formatDay, formatWhen, dayOf } from "@/shared/lib";
import { Loaded, SearchBar, Text } from "@/shared/ui";
import styles from "./chat-list.module.css";

const useTexts = defineTexts("chat-list", {
  en: {
    search: "Search my chats",
    none: "No chat has that word.",
    empty: "Your chats show up here.",
    dated: "Chat on {{day}}",
  },
  ms: {
    search: "Cari sembang saya",
    none: "Tiada sembang dengan perkataan itu.",
    empty: "Sembang anda akan muncul di sini.",
    dated: "Sembang pada {{day}}",
  },
});

/** A chat about something hard has no words in its name, only its date. */
export const useChatName = () => {
  const t = useTexts();
  const language = useLanguage();
  return (chat: Chat): string => chat.name || t("dated", { day: formatDay(dayOf(chat.lastMessageAt), language) });
};

/** The found words stand out. */
const Found = ({ text, words }: { text: string; words: string }) => {
  const at = text.toLowerCase().indexOf(words.toLowerCase());
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + words.length)}</mark>
      {text.slice(at + words.length)}
    </>
  );
};

type ItemsProps = { chats: (Chat | FoundChat)[]; words: string; current: string; onOpen: () => void };
const Items = ({ chats, words, current, onOpen }: ItemsProps) => {
  const language = useLanguage();
  const nameOf = useChatName();
  return (
    <ul className={styles.list}>
      {chats.map((chat) => (
        <li key={chat.id}>
          <Link to={chatPath(chat.id)} aria-current={chat.id === current ? "true" : undefined} onClick={onOpen}>
            <span className={styles.name}>
              <Found text={nameOf(chat)} words={words} />
            </span>
            <small>
              {"found" in chat && chat.found ? (
                <Found text={chat.found} words={words} />
              ) : (
                formatWhen(chat.lastMessageAt, language)
              )}
            </small>
          </Link>
        </li>
      ))}
    </ul>
  );
};

type Props = { current: string; onOpen: () => void };

const AllChats = (props: Props) => {
  const t = useTexts();
  return (
    <Loaded query={useServer("chats", "list", {})}>
      {(chats) => (chats.length ? <Items chats={chats} words="" {...props} /> : <Text look="muted">{t("empty")}</Text>)}
    </Loaded>
  );
};

const FoundChats = ({ words, ...props }: Props & { words: string }) => {
  const t = useTexts();
  return (
    <Loaded query={useServer("chats", "search", { words })}>
      {(chats) =>
        chats.length ? <Items chats={chats} words={words} {...props} /> : <Text look="muted">{t("none")}</Text>
      }
    </Loaded>
  );
};

export const ChatList = (props: Props) => {
  const t = useTexts();
  const [words, setWords] = useState("");
  const search = useCallback((next: string) => setWords(next), []);
  return (
    <>
      <SearchBar label={t("search")} onSearch={search} />
      {words ? <FoundChats words={words} {...props} /> : <AllChats {...props} />}
    </>
  );
};
