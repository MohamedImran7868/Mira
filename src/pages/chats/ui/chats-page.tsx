import { useState } from "react";
import { Navigate, useParams } from "react-router";
import { useServer } from "@/shared/api";
import { chatPath } from "@/shared/config";
import { defineTexts } from "@/shared/i18n";
import { ButtonLink, Dialog, Loaded } from "@/shared/ui";
import { ChatList } from "./chat-list";
import { ChatView } from "./chat-view";
import styles from "./chats-page.module.css";

const NEW = "new";

const useTexts = defineTexts("chats", {
  en: { yourChats: "Your chats", newChat: "New chat" },
  ms: { yourChats: "Sembang anda", newChat: "Sembang baharu" },
});

/** Without a chat in the address, the latest one opens. */
const LatestChat = () => {
  const chats = useServer("chats", "list", {});
  return <Loaded query={chats}>{([latest]) => <Navigate to={chatPath(latest?.id ?? NEW)} replace />}</Loaded>;
};

export const ChatsPage = () => {
  const t = useTexts();
  const { chatId } = useParams();
  const [isListOpen, setIsListOpen] = useState(false);
  if (!chatId) return <LatestChat />;
  const list = (
    <>
      <ButtonLink to={chatPath(NEW)} isWide onClick={() => setIsListOpen(false)}>
        {t("newChat")}
      </ButtonLink>
      <ChatList current={chatId} onOpen={() => setIsListOpen(false)} />
    </>
  );
  return (
    <div className={styles.chats}>
      <aside className={styles.side} aria-label={t("yourChats")}>
        <div className={styles.stay}>{list}</div>
      </aside>
      <ChatView key={chatId} chatId={chatId === NEW ? null : chatId} onAllChats={() => setIsListOpen(true)} />
      {isListOpen && (
        <Dialog title={t("yourChats")} onClose={() => setIsListOpen(false)}>
          {list}
        </Dialog>
      )}
    </div>
  );
};
