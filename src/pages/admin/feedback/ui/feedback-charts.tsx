import { Bars, Halves, LineChart, Note, Part, StarBars, useWeekName, WeekColumns } from "@/features/console";
import { useServer } from "@/shared/api";
import { defineTexts } from "@/shared/i18n";
import { Loaded } from "@/shared/ui";
import { REASONS, useReasonTexts } from "./report-reasons";

const useTexts = defineTexts("feedback-charts", {
  en: {
    trend: "Average rating each week",
    rating: "Rating",
    week: "Week",
    ratings: "Ratings, last 90 days",
    helpful: "Replies marked helpful",
    helpfulTip: "{{percent}}% helpful",
    reasons: "Why people report a reply",
    reports_one: "{{count}} report",
    reports_other: "{{count}} reports",
    note: "Last 90 days. Counts only.",
  },
  ms: {
    trend: "Penilaian purata setiap minggu",
    rating: "Penilaian",
    week: "Minggu",
    ratings: "Penilaian, 90 hari lepas",
    helpful: "Jawapan yang ditanda membantu",
    helpfulTip: "{{percent}}% membantu",
    reasons: "Sebab orang melaporkan jawapan",
    reports_other: "{{count}} laporan",
    note: "90 hari lepas. Kiraan sahaja.",
  },
});

export const FeedbackCharts = () => {
  const t = useTexts();
  const reasonName = useReasonTexts();
  const weekName = useWeekName();
  const query = useServer("admin-dashboard", "weekly", {});
  return (
    <Loaded query={query}>
      {({ ratings, stars, helpful, reasons }) => {
        const last = ratings.length - 1;
        return (
          <Halves isTop>
            <Part title={t("trend")}>
              <LineChart
                label={t("trend")}
                pointsName={t("week")}
                points={ratings.map((_, index) => weekName(last - index))}
                lines={[{ name: t("rating"), colour: "var(--chart-guest)", values: ratings }]}
                from={1}
                to={5}
                show={(rating) => `${Number.isInteger(rating) ? rating : rating.toFixed(1)}★`}
                named={[0, last]}
                height={200}
              />
            </Part>
            <Part title={t("ratings")}>
              <StarBars stars={stars} />
            </Part>
            <Part title={t("helpful")}>
              <WeekColumns
                label={t("helpful")}
                values={helpful}
                max={100}
                show={(percent) => `${percent}%`}
                tell={(percent) => t("helpfulTip", { percent })}
              />
            </Part>
            <Part title={t("reasons")}>
              <Bars
                names="line"
                bars={REASONS.map((reason) => ({
                  name: reasonName(reason),
                  value: reasons[reason],
                  tip: t("reports", { count: reasons[reason] }),
                }))}
              />
              <Note>{t("note")}</Note>
            </Part>
          </Halves>
        );
      }}
    </Loaded>
  );
};
