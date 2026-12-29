import { useMe } from "@/shared/auth";
import { defineTexts } from "@/shared/i18n";
import { Columns, HillBand, Page, Title } from "@/shared/ui";
import { FirstMessage } from "./first-message";
import { GuestChatOffer } from "./guest-chat-offer";
import { LatestChats } from "./latest-chats";
import { MoodNow } from "./mood-now";
import { ThisWeek } from "./this-week";

const useTexts = defineTexts("today", {
  en: {
    tab: "Today",
    morning: "Good morning, {{name}}.",
    afternoon: "Good afternoon, {{name}}.",
    evening: "Good evening, {{name}}.",
    night: "Still up, {{name}}?",
  },
  ms: {
    tab: "Hari ini",
    morning: "Selamat pagi, {{name}}.",
    afternoon: "Selamat petang, {{name}}.",
    evening: "Selamat malam, {{name}}.",
    night: "Belum tidur, {{name}}?",
  },
});

const partOfDay = (hour: number) => {
  if (hour < 5) return "night";
  if (hour < 12) return "morning";
  return hour < 19 ? "afternoon" : "evening";
};

export const TodayPage = () => {
  const t = useTexts();
  const { name } = useMe();
  return (
    <>
      <HillBand>
        <Title tab={t("tab")}>{t(partOfDay(new Date().getHours()), { name })}</Title>
        <FirstMessage />
        <MoodNow />
      </HillBand>
      <Page>
        <GuestChatOffer />
        <Columns>
          <LatestChats />
          <ThisWeek />
        </Columns>
      </Page>
    </>
  );
};
