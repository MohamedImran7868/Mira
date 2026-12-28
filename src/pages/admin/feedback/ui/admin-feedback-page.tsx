import { Console } from "@/features/console";
import { defineTexts } from "@/shared/i18n";
import { Page } from "@/shared/ui";
import { FeedbackCharts } from "./feedback-charts";
import { FeedbackList } from "./feedback-list";
import { ReportedReplies } from "./reported-replies";

const useTexts = defineTexts("admin-feedback", {
  en: { title: "Feedback", about: "What people think of Mira, and the replies they reported." },
  ms: { title: "Maklum balas", about: "Pendapat orang tentang Mira, dan jawapan yang mereka laporkan." },
});

export const AdminFeedbackPage = () => {
  const t = useTexts();
  return (
    <>
      <Console title={t("title")} about={t("about")}>
        <FeedbackCharts />
      </Console>
      <Page>
        <FeedbackList />
        <ReportedReplies />
      </Page>
    </>
  );
};
