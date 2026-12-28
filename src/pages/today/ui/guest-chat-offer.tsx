import { useNavigate } from "react-router";
import { forgetGuestChat, useGuestChat } from "@/features/chat-messages";
import { useChange } from "@/shared/api";
import { chatPath } from "@/shared/config";
import { defineTexts } from "@/shared/i18n";
import { Button, Failure, Line } from "@/shared/ui";
import styles from "./today-page.module.css";

const useTexts = defineTexts("guest-chat-offer", {
  en: { ask: "Bring your guest chat with you?", bring: "Bring it", leave: "Leave it behind" },
  ms: { ask: "Bawa sembang tetamu anda bersama?", bring: "Bawa", leave: "Tinggalkan" },
});

/** Someone who just signed up can keep what they wrote as a guest, in this tab. */
export const GuestChatOffer = () => {
  const t = useTexts();
  const navigate = useNavigate();
  const { lines } = useGuestChat();
  const bring = useChange("chats", "bringGuestChat", {
    refresh: [["chats", "list"]],
    onDone: ({ chatId }) => {
      forgetGuestChat();
      void navigate(chatPath(chatId));
    },
  });
  if (!lines.length) return null;
  return (
    <section className={styles.offer}>
      <b>{t("ask")}</b>
      <Line>
        <Button onClick={() => bring.mutate({ lines })} disabled={bring.isPending}>
          {t("bring")}
        </Button>
        <Button variant="plain" onClick={forgetGuestChat}>
          {t("leave")}
        </Button>
      </Line>
      <Failure error={bring.error} />
    </section>
  );
};
