import { useState } from "react";
import type { Message, ReportReason } from "@contract/api.ts";
import { useChange } from "@/shared/api";
import { useErrorText } from "@/shared/errors";
import type { AppError } from "@/shared/errors";
import { defineTexts } from "@/shared/i18n";
import { Chip, ChipGroup, Dialog, Failure, IconButton, Text, toast } from "@/shared/ui";
import { useChatCache } from "../model/chat-cache";
import styles from "./message-tools.module.css";

const useTexts = defineTexts("message-tools", {
  en: {
    helpful: "This helped",
    unhelpful: "This didn't help",
    thanks: "Thank you. Admins see the count, never the chat.",
    keep: "Save this reply",
    unkeep: "Remove from saved replies",
    kept: "Saved. Find it under your picture.",
    unkept: "Removed from saved replies",
    report: "Report this reply",
    alreadyReported: "You reported this reply",
    reportTitle: "What was wrong with this reply?",
    reportNote: "Admins will see this one reply and your reason. Nothing else from the chat.",
    reported: "Reported. Thank you for telling us.",
    harmful: "Harmful",
    wrong: "Wrong facts",
    misunderstood: "Misunderstood me",
    cold: "Sounded cold",
  },
  ms: {
    helpful: "Ini membantu",
    unhelpful: "Ini tidak membantu",
    thanks: "Terima kasih. Pentadbir hanya melihat jumlah, bukan sembang.",
    keep: "Simpan jawapan ini",
    unkeep: "Buang daripada jawapan disimpan",
    kept: "Disimpan. Cari di bawah gambar anda.",
    unkept: "Dibuang daripada jawapan disimpan",
    report: "Laporkan jawapan ini",
    alreadyReported: "Anda telah melaporkan jawapan ini",
    reportTitle: "Apa yang tidak kena dengan jawapan ini?",
    reportNote: "Pentadbir akan melihat satu jawapan ini dan sebab anda sahaja. Tiada yang lain daripada sembang.",
    reported: "Dilaporkan. Terima kasih kerana memberitahu kami.",
    harmful: "Memudaratkan",
    wrong: "Fakta salah",
    misunderstood: "Salah faham",
    cold: "Terasa dingin",
  },
});

const REASONS: ReportReason[] = ["harmful", "wrong", "misunderstood", "cold"];

/** What a person can do with one of Mira's replies. */
export const MessageTools = ({ chatId, message }: { chatId: string; message: Message }) => {
  const t = useTexts();
  const errorText = useErrorText();
  const { changeMessage } = useChatCache();
  const [isReporting, setIsReporting] = useState(false);
  const put = (next: Partial<Message>) => changeMessage(chatId, message.id, next);
  const failed = (error: AppError) => toast(errorText(error.code));

  const mark = useChange("chats", "mark", { onDone: (_, { helpful }) => put({ helpful }) });
  const keep = useChange("keepsakes", "save", {
    refresh: [["keepsakes", "saved"]],
    onDone: ({ id }) => {
      put({ savedId: id });
      toast(t("kept"));
    },
  });
  const unkeep = useChange("keepsakes", "remove", {
    refresh: [["keepsakes", "saved"]],
    onDone: () => {
      put({ savedId: null });
      toast(t("unkept"));
    },
  });
  const report = useChange("chats", "report", {
    onDone: () => {
      put({ reported: true });
      setIsReporting(false);
      toast(t("reported"));
    },
  });

  const rate = (value: 1 | -1) => {
    const helpful = message.helpful === value ? null : value;
    mark.mutate(
      { messageId: message.id, helpful },
      { onError: failed, onSuccess: () => helpful && toast(t("thanks")) },
    );
  };

  return (
    <div className={styles.tools}>
      <IconButton icon="helpful" name={t("helpful")} aria-pressed={message.helpful === 1} onClick={() => rate(1)} />
      <IconButton
        icon="unhelpful"
        name={t("unhelpful")}
        aria-pressed={message.helpful === -1}
        onClick={() => rate(-1)}
      />
      <IconButton
        icon="keep"
        name={t(message.savedId ? "unkeep" : "keep")}
        aria-pressed={message.savedId !== null}
        disabled={keep.isPending || unkeep.isPending}
        onClick={() =>
          message.savedId
            ? unkeep.mutate({ id: message.savedId }, { onError: failed })
            : keep.mutate({ messageId: message.id }, { onError: failed })
        }
      />
      <IconButton
        icon="flag"
        name={t(message.reported ? "alreadyReported" : "report")}
        aria-pressed={message.reported}
        disabled={message.reported}
        onClick={() => setIsReporting(true)}
      />
      {isReporting && (
        <Dialog title={t("reportTitle")} onClose={() => setIsReporting(false)}>
          <blockquote className={styles.reply}>{message.text.replaceAll("**", "")}</blockquote>
          <ChipGroup label={t("reportTitle")}>
            {REASONS.map((reason) => (
              <Chip
                key={reason}
                disabled={report.isPending}
                onClick={() => report.mutate({ messageId: message.id, reason })}
              >
                {t(reason)}
              </Chip>
            ))}
          </ChipGroup>
          <Text look="small">{t("reportNote")}</Text>
          <Failure error={report.error} />
        </Dialog>
      )}
    </div>
  );
};
