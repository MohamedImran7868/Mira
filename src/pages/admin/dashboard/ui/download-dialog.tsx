import type { OutputOf } from "@/shared/api";
import { useChange } from "@/shared/api";
import { defineTexts } from "@/shared/i18n";
import { saveFile, toCsv } from "@/shared/lib";
import { Button, Dialog, Failure, Text } from "@/shared/ui";

const useTexts = defineTexts("download-numbers", {
  en: {
    title: "Download numbers",
    text: "Two spreadsheet files for the last {{days}} days. They open in Excel or Google Sheets.",
    private: "No names, no emails and nothing people wrote.",
    daily: "Daily numbers",
    feedback: "Feedback",
    day: "Day",
    userMessages: "User messages",
    guestMessages: "Guest messages",
    chats: "Chats",
    guestChats: "Guest chats",
    helpful: "Marked helpful",
    unhelpful: "Marked not helpful",
    rating: "Rating",
    topics: "About",
    status: "Status",
  },
  ms: {
    title: "Muat turun angka",
    text: "Dua fail hamparan untuk {{days}} hari lepas. Boleh dibuka dalam Excel atau Google Sheets.",
    private: "Tiada nama, tiada e-mel dan tiada apa yang ditulis orang.",
    daily: "Angka harian",
    feedback: "Maklum balas",
    day: "Hari",
    userMessages: "Mesej pengguna",
    guestMessages: "Mesej tetamu",
    chats: "Sembang",
    guestChats: "Sembang tetamu",
    helpful: "Ditanda membantu",
    unhelpful: "Ditanda tidak membantu",
    rating: "Penilaian",
    topics: "Tentang",
    status: "Status",
  },
});

const COLUMNS = {
  daily: ["day", "userMessages", "guestMessages", "chats", "guestChats", "helpful", "unhelpful"],
  feedback: ["day", "rating", "topics", "status"],
} as const;

export const DownloadDialog = ({ days, onClose }: { days: 7 | 30 | 90; onClose: () => void }) => {
  const t = useTexts();
  const sheet = useChange("admin-dashboard", "sheet", {
    onDone: ({ rows }: OutputOf<"admin-dashboard", "sheet">, { kind }) => {
      const titles = COLUMNS[kind].map((column) => t(column));
      saveFile(`mira-${kind}-${days}-days.csv`, toCsv([titles, ...rows]), "text/csv");
    },
  });
  return (
    <Dialog
      title={t("title")}
      onClose={onClose}
      actions={
        <>
          <Button
            isBusy={sheet.isPending && sheet.variables.kind === "daily"}
            onClick={() => sheet.mutate({ days, kind: "daily" })}
          >
            {t("daily")}
          </Button>
          <Button
            variant="quiet"
            isBusy={sheet.isPending && sheet.variables.kind === "feedback"}
            onClick={() => sheet.mutate({ days, kind: "feedback" })}
          >
            {t("feedback")}
          </Button>
        </>
      }
    >
      <p>{t("text", { days })}</p>
      <Text look="muted">{t("private")}</Text>
      <Failure error={sheet.error} />
    </Dialog>
  );
};
