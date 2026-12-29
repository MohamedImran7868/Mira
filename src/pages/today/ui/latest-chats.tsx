import { Link } from "react-router";
import { useServer } from "@/shared/api";
import { chatPath } from "@/shared/config";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { dayOf, formatDay, formatWhen } from "@/shared/lib";
import { Loaded, Section, Text } from "@/shared/ui";
import styles from "./today-page.module.css";

const useTexts = defineTexts("latest-chats", {
  en: {
    title: "Pick up again",
    none: "Your chats show up here, so you can come back to them.",
    dated: "Chat on {{day}}",
  },
  ms: {
    title: "Sambung semula",
    none: "Sembang anda akan muncul di sini untuk disambung.",
    dated: "Sembang pada {{day}}",
  },
});

const SHOWN = 4;

export const LatestChats = () => {
  const t = useTexts();
  const language = useLanguage();
  return (
    <Section title={t("title")}>
      <Loaded query={useServer("chats", "list", {})}>
        {(chats) =>
          chats.length ? (
            <ul className={styles.chats}>
              {chats.slice(0, SHOWN).map((chat) => (
                <li key={chat.id}>
                  <Link viewTransition to={chatPath(chat.id)}>
                    <span>{chat.name || t("dated", { day: formatDay(dayOf(chat.lastMessageAt), language) })}</span>
                    <span>{formatWhen(chat.lastMessageAt, language)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Text look="muted">{t("none")}</Text>
          )
        }
      </Loaded>
    </Section>
  );
};
