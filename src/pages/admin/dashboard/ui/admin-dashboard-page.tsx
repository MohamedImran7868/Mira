import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { DashboardNumbers } from "@contract/api.ts";
import { ColourKey, Console, LineChart, Part, StarBars, Working } from "@/features/console";
import { serverQuery, useSiteState } from "@/shared/api";
import { useMe } from "@/shared/auth";
import { PATHS } from "@/shared/config";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { formatDay } from "@/shared/lib";
import { Button, ButtonLink, ChipChoice, Loaded, Page } from "@/shared/ui";
import styles from "./admin-dashboard-page.module.css";
import { BusyHours } from "./busy-hours";
import { DownloadDialog } from "./download-dialog";
import { FreeReplies } from "./free-replies";
import { KeyNumbers } from "./key-numbers";
import { LatestNews } from "./latest-news";
import { MoodRing } from "./mood-ring";

const useTexts = defineTexts("admin-dashboard", {
  en: {
    title: "Dashboard",
    online: "Mira is online",
    paused: "Mira is paused",
    period: "Period",
    days: "{{count}} days",
    download: "Download",
    invite: "Invite admin",
    messages: "Messages a day",
    messagesLabel: "Messages a day from users and guests, last {{days}} days.",
    day: "Day",
    users: "Users",
    guests: "Guests",
    ratings: "Ratings",
  },
  ms: {
    title: "Papan pemuka",
    online: "Mira dalam talian",
    paused: "Mira dijeda",
    period: "Tempoh",
    days: "{{count}} hari",
    download: "Muat turun",
    invite: "Jemput pentadbir",
    messages: "Mesej sehari",
    messagesLabel: "Mesej sehari daripada pengguna dan tetamu, {{days}} hari lepas.",
    day: "Hari",
    users: "Pengguna",
    guests: "Tetamu",
    ratings: "Penilaian",
  },
});

const PERIODS = ["7", "30", "90"] as const;
type Period = (typeof PERIODS)[number];
export type Days = 7 | 30 | 90;

const Messages = ({ numbers }: { numbers: DashboardNumbers }) => {
  const t = useTexts();
  const language = useLanguage();
  const { days } = numbers;
  const last = days.length - 1;
  const lines = [
    { name: t("users"), colour: "var(--chart-user)", values: days.map((day) => day.users) },
    { name: t("guests"), colour: "var(--chart-guest)", values: days.map((day) => day.guests) },
  ];
  return (
    <Part title={t("messages")} aside={<ColourKey items={lines} />}>
      <LineChart
        label={t("messagesLabel", { days: days.length })}
        pointsName={t("day")}
        points={days.map(({ day }) => formatDay(day, language, { day: "numeric", month: "short" }))}
        lines={lines}
        named={[0, Math.round(last / 2), last]}
      />
    </Part>
  );
};

export const AdminDashboardPage = () => {
  const t = useTexts();
  const { isSuperAdmin } = useMe();
  const { paused } = useSiteState();
  const [period, setPeriod] = useState<Period>("30");
  const [isDownloading, setIsDownloading] = useState(false);
  const days = Number(period) as Days;
  // The old numbers stay until the new ones arrive, so the page doesn't jump.
  const query = useQuery({ ...serverQuery("admin-dashboard", "numbers", { days }), placeholderData: keepPreviousData });
  return (
    <>
      <Console
        title={t("title")}
        about={<Working isWorking={!paused}>{t(paused ? "paused" : "online")}</Working>}
        actions={
          <>
            <ChipChoice
              label={t("period")}
              value={period}
              options={PERIODS.map((value) => ({ value, label: t("days", { count: value }) }))}
              onChoose={setPeriod}
            />
            {isSuperAdmin && (
              <>
                <Button variant="quiet" onClick={() => setIsDownloading(true)}>
                  {t("download")}
                </Button>
                <ButtonLink viewTransition to={PATHS.adminTeam} state={{ invite: true }}>
                  {t("invite")}
                </ButtonLink>
              </>
            )}
          </>
        }
      >
        <Loaded query={query}>
          {(numbers) => (
            <>
              <KeyNumbers numbers={numbers} />
              <div className={styles.first}>
                <Messages numbers={numbers} />
                <MoodRing moods={numbers.moods} />
              </div>
              <div className={styles.second}>
                <BusyHours hours={numbers.hours} />
                <FreeReplies numbers={numbers} />
                <Part title={t("ratings")}>
                  <StarBars stars={numbers.stars} />
                </Part>
              </div>
            </>
          )}
        </Loaded>
      </Console>
      {query.data && (
        <Page>
          <LatestNews numbers={query.data} />
        </Page>
      )}
      {isDownloading && <DownloadDialog days={days} onClose={() => setIsDownloading(false)} />}
    </>
  );
};
