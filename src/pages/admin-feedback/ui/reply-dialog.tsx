import { useQueryClient } from "@tanstack/react-query";
import type { FeedbackEntry } from "@contract/api.ts";
import { callServer, findEmpty, LIMITS, useForm } from "@/shared/api";
import { defineTexts, useCommonTexts } from "@/shared/i18n";
import { Button, Dialog, Failure, Fields, Text, TextArea, toast } from "@/shared/ui";
import styles from "./admin-feedback-page.module.css";

const useTexts = defineTexts("feedback-reply", {
  en: {
    title: "Reply to {{from}}",
    wrote: "They wrote",
    noWords: "They only gave {{rating}} of 5.",
    yours: "Your reply",
    hint: "They see it on their Feedback page, with your name.",
    sent: "Your reply is sent",
  },
  ms: {
    title: "Balas kepada {{from}}",
    wrote: "Mereka menulis",
    noWords: "Mereka hanya memberi {{rating}} daripada 5.",
    yours: "Balasan anda",
    hint: "Mereka melihatnya di halaman Maklum balas, bersama nama anda.",
    sent: "Balasan anda telah dihantar",
  },
});

export const ReplyDialog = ({ entry, onClose }: { entry: FeedbackEntry; onClose: () => void }) => {
  const t = useTexts();
  const common = useCommonTexts();
  const client = useQueryClient();
  const form = useForm(["text"], {
    check: (values) => findEmpty(values, ["text"]),
    send: async ({ text }) => {
      await callServer("admin-feedback", "reply", { id: entry.id, text: text.trim() });
      await client.invalidateQueries({ queryKey: ["admin-feedback", "list"] });
      toast(t("sent"));
      onClose();
    },
  });
  return (
    <Dialog
      title={t("title", { from: entry.from })}
      onClose={onClose}
      actions={
        !entry.reply && (
          <Button type="submit" form="feedback-reply" disabled={form.isSending}>
            {common("send")}
          </Button>
        )
      }
    >
      <blockquote className={styles.quote}>
        <Text look="small">{t("wrote")}</Text>
        {entry.text || t("noWords", { rating: entry.rating })}
      </blockquote>
      {entry.reply ? (
        <blockquote className={styles.quote}>
          <Text look="small">{t("yours")}</Text>
          {entry.reply}
        </blockquote>
      ) : (
        <form id="feedback-reply" onSubmit={form.onSubmit} noValidate>
          <Fields>
            <TextArea
              name="text"
              label={t("yours")}
              hint={t("hint")}
              rows={4}
              maxLength={LIMITS.feedbackReply}
              error={form.errors.text}
              autoFocus
            />
            <Failure error={form.failure} />
          </Fields>
        </form>
      )}
    </Dialog>
  );
};
