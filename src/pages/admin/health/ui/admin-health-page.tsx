import type { Health } from "@contract/api.ts";
import { Console, Halves, LineChart, Part, Working } from "@/features/console";
import { useServer } from "@/shared/api";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { formatTime, formatWhen } from "@/shared/lib";
import { Loaded, Page, Section, Table } from "@/shared/ui";
import { useHalfHourName } from "../lib/half-hours";
import styles from "./admin-health-page.module.css";
import { DayStrips } from "./day-strips";
import { usePartTexts } from "./parts";

const useTexts = defineTexts("admin-health", {
  en: {
    title: "Health",
    about: "Checked every five minutes.",
    fine: "Everything people need is working",
    trouble: "{{parts}}: not working well right now",
    unknown: "Nothing has been checked yet",
    day: "Last 24 hours",
    answers: "Seconds until Mira answers",
    seconds: "Seconds",
    when: "When",
    problems: "Recent problems",
    none: "No problems in the last 24 hours.",
    what: "What happened",
    long: "How long",
    slow: "{{part}}: slow",
    down: "{{part}}: down",
    minutes_one: "{{count}} minute",
    minutes_other: "{{count}} minutes",
  },
  ms: {
    title: "Kesihatan sistem",
    about: "Disemak setiap lima minit.",
    fine: "Semua yang diperlukan orang berfungsi",
    trouble: "{{parts}}: tidak berfungsi dengan baik sekarang",
    unknown: "Belum ada apa-apa disemak",
    day: "24 jam lepas",
    answers: "Saat sehingga Mira menjawab",
    seconds: "Saat",
    when: "Bila",
    problems: "Masalah terkini",
    none: "Tiada masalah dalam 24 jam lepas.",
    what: "Apa yang berlaku",
    long: "Berapa lama",
    slow: "{{part}}: perlahan",
    down: "{{part}}: tergendala",
    minutes_other: "{{count}} minit",
  },
});

const Summary = ({ health }: { health: Health }) => {
  const t = useTexts();
  const partName = usePartTexts();
  const troubled = health.parts.filter(({ now }) => now === "slow" || now === "down");
  const isUnknown = health.parts.every(({ now }) => now === null);
  return (
    <p className={styles.summary}>
      <Working isWorking={!troubled.length && !isUnknown}>
        {isUnknown && t("unknown")}
        {!isUnknown &&
          (troubled.length
            ? t("trouble", { parts: troubled.map(({ part }) => partName(part)).join(", ") })
            : t("fine"))}
      </Working>
    </p>
  );
};

const AnswerTimes = ({ seconds }: { seconds: Health["replySeconds"] }) => {
  const t = useTexts();
  const nameOf = useHalfHourName();
  const last = seconds.length - 1;
  return (
    <LineChart
      label={t("answers")}
      pointsName={t("when")}
      points={seconds.map((_, slot) => nameOf(slot, seconds.length))}
      lines={[{ name: t("seconds"), colour: "var(--chart-user)", values: seconds }]}
      named={[0, last]}
      height={210}
    />
  );
};

export const AdminHealthPage = () => {
  const t = useTexts();
  const partName = usePartTexts();
  const language = useLanguage();
  const query = useServer("admin-health", "get", {});
  return (
    <>
      <Console title={t("title")} about={t("about")}>
        <Loaded query={query}>
          {(health) => (
            <>
              <Summary health={health} />
              <Halves isTop>
                <Part title={t("day")}>
                  <DayStrips parts={health.parts} />
                </Part>
                <Part title={t("answers")}>
                  <AnswerTimes seconds={health.replySeconds} />
                </Part>
              </Halves>
            </>
          )}
        </Loaded>
      </Console>
      {query.data && (
        <Page>
          <Section title={t("problems")}>
            <Table
              label={t("problems")}
              items={query.data.problems}
              keyOf={({ part, from }) => `${part} ${from}`}
              empty={t("none")}
              columns={[
                {
                  title: t("what"),
                  show: ({ part, status }) => t(status === "down" ? "down" : "slow", { part: partName(part) }),
                },
                {
                  title: t("when"),
                  show: ({ from }) => `${formatWhen(from, language)}, ${formatTime(from, language)}`,
                },
                { title: t("long"), show: ({ minutes }) => t("minutes", { count: minutes }) },
              ]}
            />
          </Section>
        </Page>
      )}
    </>
  );
};
