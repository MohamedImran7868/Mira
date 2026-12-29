import { useChange, useServer } from "@/shared/api";
import { useErrorText } from "@/shared/errors";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { formatWhen } from "@/shared/lib";
import { IconButton, Loaded, Page, Text, Title, toast } from "@/shared/ui";
import styles from "./saved-replies-page.module.css";

const useTexts = defineTexts("saved-replies", {
  en: {
    title: "Words you kept",
    none: "Nothing here yet.",
    how: "Tap the bookmark under any reply to keep it here. It stays even if you delete the chat.",
    remove: "Remove",
    removed: "Removed",
  },
  ms: {
    title: "Kata-kata yang disimpan",
    none: "Belum ada apa-apa.",
    how: "Tekan penanda buku di bawah mana-mana jawapan untuk menyimpannya di sini. Ia kekal walaupun sembang dipadam.",
    remove: "Buang",
    removed: "Dibuang",
  },
});

export const SavedRepliesPage = () => {
  const t = useTexts();
  const errorText = useErrorText();
  const language = useLanguage();
  const saved = useServer("keepsakes", "saved", {});
  const remove = useChange("keepsakes", "remove", {
    refresh: [
      ["keepsakes", "saved"],
      ["chats", "read"],
    ],
    onDone: () => toast(t("removed")),
  });
  return (
    <Page>
      <Title>{t("title")}</Title>
      <Loaded query={saved}>
        {(replies) =>
          replies.length ? (
            <div className={styles.kept}>
              {replies.map((reply) => (
                <figure key={reply.id} className={styles.reply}>
                  <blockquote>{reply.body.replaceAll("**", "")}</blockquote>
                  <figcaption>
                    {[reply.chatName, formatWhen(reply.savedAt, language)].filter(Boolean).join(", ")}
                    <IconButton
                      icon="cross"
                      name={t("remove")}
                      disabled={remove.isPending}
                      onClick={() =>
                        remove.mutate({ id: reply.id }, { onError: (error) => toast(errorText(error.code)) })
                      }
                    />
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <Text look="lead">{t("none")}</Text>
          )
        }
      </Loaded>
      <Text look="muted">{t("how")}</Text>
    </Page>
  );
};
