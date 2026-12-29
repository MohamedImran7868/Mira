import { useChange, useServer } from "@/shared/api";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { formatWhen } from "@/shared/lib";
import { Button, Failure, Line, Loaded, Section, Tag, Text } from "@/shared/ui";
import styles from "./admin-feedback-page.module.css";
import { useReasonTexts } from "./report-reasons";

const useTexts = defineTexts("reported-replies", {
  en: {
    title: "Reported replies",
    about: "You see the one reply a person reported, never the rest of the chat.",
    reviewed: "Mark as reviewed",
    none: "All reviewed.",
  },
  ms: {
    title: "Jawapan yang dilaporkan",
    about: "Anda hanya melihat satu jawapan yang dilaporkan, tidak sekali-kali sembang selebihnya.",
    reviewed: "Tanda sudah disemak",
    none: "Semua sudah disemak.",
  },
});

export const ReportedReplies = () => {
  const t = useTexts();
  const reasonName = useReasonTexts();
  const language = useLanguage();
  const query = useServer("admin-feedback", "reports", {});
  const review = useChange("admin-feedback", "review", { refresh: [["admin-feedback", "reports"]] });
  return (
    <Section title={t("title")}>
      <Text look="muted">{t("about")}</Text>
      <Failure error={review.error} />
      <Loaded query={query}>
        {(reports) =>
          reports.length ? (
            <div className={styles.reports}>
              {reports.map(({ id, reason, body, at }) => (
                <article key={id}>
                  <Line isSpread>
                    <Tag tone={reason === "harmful" ? "warning" : "main"}>{reasonName(reason)}</Tag>
                    <Text as="span" look="muted">
                      {formatWhen(at, language)}
                    </Text>
                  </Line>
                  <p>{body.replaceAll("**", "")}</p>
                  <Button
                    variant="plain"
                    isBusy={review.isPending && review.variables.id === id}
                    onClick={() => review.mutate({ id })}
                  >
                    {t("reviewed")}
                  </Button>
                </article>
              ))}
            </div>
          ) : (
            <p className={styles.none}>{t("none")}</p>
          )
        }
      </Loaded>
    </Section>
  );
};
