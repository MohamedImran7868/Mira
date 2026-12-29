import { useState } from "react";
import { Link } from "react-router";
import { MoodDays, WeekGrid } from "@/features/mood-days";
import { useServer } from "@/shared/api";
import { PATHS } from "@/shared/config";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { addDays, dayOf, formatDay } from "@/shared/lib";
import { usePreferences } from "@/shared/preferences";
import { Button, Line, Loaded, MoodLegend, Page, Text, Title } from "@/shared/ui";
import { daysOf, emptyBefore, monthOf, moveMonth } from "../model/month";
import { type Insight, whatStandsOut } from "../model/what-stands-out";
import styles from "./mood-page.module.css";

const useTexts = defineTexts("mood", {
  en: {
    tab: "Mood",
    earlier: "Earlier",
    later: "Later",
    noted_one: "{{count}} day noted",
    noted_other: "{{count}} days noted",
    standsOut: "What stands out",
    tooFew: "Not much yet. After about five noted days, this says what they have in common.",
    light: "You felt good or okay on {{days}} of the {{noted}} days you noted.",
    heavy: "{{days}} of the {{noted}} days you noted felt low, worried or upset. That's a lot to carry.",
    weekday: "Harder days came most often on a {{weekday}}.",
    support: "Support has people to call and things that help.",
    private: "Only you can see this page. Tap a day to note or change it.",
    guesses: "Mira guesses some days from your chats. You can turn that off in",
    noGuesses: "Mira doesn't guess your mood. You can turn that on in",
    profile: "your profile",
  },
  ms: {
    tab: "Perasaan",
    earlier: "Sebelum",
    later: "Selepas",
    noted_other: "{{count}} hari dicatat",
    standsOut: "Apa yang ketara",
    tooFew: "Belum banyak. Selepas kira-kira lima hari dicatat, bahagian ini menunjukkan persamaannya.",
    light: "Anda berasa baik atau biasa pada {{days}} daripada {{noted}} hari yang dicatat.",
    heavy: "{{days}} daripada {{noted}} hari yang dicatat terasa sedih, risau atau marah. Itu berat untuk ditanggung.",
    weekday: "Hari yang sukar paling kerap jatuh pada hari {{weekday}}.",
    support: "Sokongan ada orang untuk dihubungi dan perkara yang membantu.",
    private: "Hanya anda boleh melihat halaman ini. Tekan satu hari untuk mencatat atau mengubahnya.",
    guesses: "Mira meneka sesetengah hari daripada sembang anda. Anda boleh mematikannya di",
    noGuesses: "Mira tidak meneka perasaan anda. Anda boleh menghidupkannya di",
    profile: "profil anda",
  },
});

const MONDAY = "2026-01-05";

const StandsOut = ({ insight }: { insight: Insight }) => {
  const t = useTexts();
  const language = useLanguage();
  if (insight.kind === "tooFew") return <p>{t("tooFew")}</p>;
  const { days, noted, isLight, hardWeekday } = insight;
  // The first Sunday of 2026 is the 4th, so weekday 0 to 6 falls on the 4th to the 10th.
  const weekday =
    hardWeekday === null ? "" : formatDay(addDays("2026-01-04", hardWeekday), language, { weekday: "long" });
  return (
    <>
      <p>
        {t(isLight ? "light" : "heavy", { days, noted })} {weekday && t("weekday", { weekday })}
      </p>
      {!isLight && (
        <p>
          <Link viewTransition to={PATHS.support}>
            {t("support")}
          </Link>
        </p>
      )}
    </>
  );
};

export const MoodPage = () => {
  const t = useTexts();
  const language = useLanguage();
  const { guessMood } = usePreferences();
  const today = dayOf();
  const [month, setMonth] = useState(() => monthOf(today));
  const days = daysOf(month);
  const [from = today] = days;
  const moods = useServer("moods", "list", { from, to: days.at(-1) ?? today });
  const isThisYear = month.slice(0, 4) === today.slice(0, 4);
  const name = formatDay(from, language, { month: "long", ...(isThisYear ? {} : { year: "numeric" }) });
  return (
    <Page width="medium">
      <Line isSpread>
        <Title tab={t("tab")}>{name}</Title>
        <Line>
          <Text as="span" look="muted">
            {moods.data && t("noted", { count: moods.data.length })}
          </Text>
          <Button variant="quiet" onClick={() => setMonth(moveMonth(month, -1))}>
            {t("earlier")}
          </Button>
          <Button variant="quiet" disabled={month >= monthOf(today)} onClick={() => setMonth(moveMonth(month, 1))}>
            {t("later")}
          </Button>
        </Line>
      </Line>
      <div className={styles.calendar}>
        <Loaded query={moods}>
          {(found) => (
            <>
              <WeekGrid>
                {Array.from({ length: 7 }, (_, index) => (
                  <span key={index} className={styles.weekday}>
                    {formatDay(addDays(MONDAY, index), language, { weekday: "short" })}
                  </span>
                ))}
                {Array.from({ length: emptyBefore(month) }, (_, index) => (
                  <span key={index} />
                ))}
                <MoodDays days={days} moods={found} labelOf={(day) => String(Number(day.slice(8)))} />
              </WeekGrid>
              <MoodLegend />
              <section className={styles.insight}>
                <h2>{t("standsOut")}</h2>
                <StandsOut insight={whatStandsOut(found)} />
              </section>
            </>
          )}
        </Loaded>
      </div>
      <Text look="muted">
        {t("private")} {t(guessMood ? "guesses" : "noGuesses")}{" "}
        <Link viewTransition to={PATHS.profile}>
          {t("profile")}
        </Link>
        .
      </Text>
    </Page>
  );
};
