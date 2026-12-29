import type { DashboardNumbers } from "@contract/api.ts";
import { ActivityLine, StrongWords } from "@/features/console";
import { useMe } from "@/shared/auth";
import { PATHS } from "@/shared/config";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { formatWhen } from "@/shared/lib";
import { ButtonLink, Columns, Section, Text } from "@/shared/ui";
import styles from "./admin-dashboard-page.module.css";

const useTexts = defineTexts("latest-news", {
  en: {
    feedback: "Latest feedback",
    all: "See all",
    noFeedback: "No feedback yet.",
    rating: "{{rating}} of 5",
    noWords: "No words, only a rating",
    activity: "Recent activity",
    noActivity: "Nothing has happened yet.",
    crisis: "Crisis replies this week",
    crisisNote:
      "Times Mira showed the helplines first. No names, and hidden when there are fewer than 10. Only super admins see this.",
    few: "Fewer than 10",
  },
  ms: {
    feedback: "Maklum balas terkini",
    all: "Lihat semua",
    noFeedback: "Belum ada maklum balas.",
    rating: "{{rating}} daripada 5",
    noWords: "Tiada kata-kata, hanya penilaian",
    activity: "Aktiviti terkini",
    noActivity: "Belum ada apa-apa berlaku.",
    crisis: "Jawapan krisis minggu ini",
    crisisNote:
      "Berapa kali Mira menunjukkan talian bantuan dahulu. Tanpa nama, dan disembunyikan apabila kurang daripada 10. Hanya pentadbir utama melihatnya.",
    few: "Kurang daripada 10",
  },
});

export const LatestNews = ({ numbers }: { numbers: DashboardNumbers }) => {
  const t = useTexts();
  const language = useLanguage();
  const { isSuperAdmin, areas } = useMe();
  const { latestFeedback, activity, crisisReplies } = numbers;
  const seesFeedback = isSuperAdmin || areas.includes("feedback");
  return (
    <>
      <Columns>
        {seesFeedback && (
          <Section
            title={t("feedback")}
            actions={
              <ButtonLink viewTransition variant="plain" to={PATHS.adminFeedback}>
                {t("all")}
              </ButtonLink>
            }
          >
            {latestFeedback.length ? (
              <ul className={styles.news}>
                {latestFeedback.map(({ id, rating, text, strongWords }) => (
                  <li key={id}>
                    {text ? <StrongWords isHidden={strongWords}>{text}</StrongWords> : <span>{t("noWords")}</span>}
                    <b>{t("rating", { rating })}</b>
                  </li>
                ))}
              </ul>
            ) : (
              <Text look="muted">{t("noFeedback")}</Text>
            )}
          </Section>
        )}
        {isSuperAdmin && (
          <Section title={t("activity")}>
            {activity.length ? (
              <ul className={styles.news}>
                {activity.map((entry) => (
                  <li key={entry.id}>
                    <ActivityLine activity={entry} />
                    <Text as="span" look="muted">
                      {formatWhen(entry.at, language)}
                    </Text>
                  </li>
                ))}
              </ul>
            ) : (
              <Text look="muted">{t("noActivity")}</Text>
            )}
          </Section>
        )}
      </Columns>
      {crisisReplies !== undefined && (
        <section className={styles.crisis}>
          <div>
            <h2>{t("crisis")}</h2>
            <p>{t("crisisNote")}</p>
          </div>
          <strong className={crisisReplies === null ? styles.few : undefined}>{crisisReplies ?? t("few")}</strong>
        </section>
      )}
    </>
  );
};
