import type { DashboardNumbers } from "@contract/api.ts";
import { CountUp } from "@/features/console";
import { defineTexts } from "@/shared/i18n";
import { growth, signed } from "../lib/compare";
import styles from "./admin-dashboard-page.module.css";

const useTexts = defineTexts("key-numbers", {
  en: {
    users: "Users",
    newUsers: "+{{number}} in this period",
    chats: "Chats",
    guestChats: "Guest chats",
    rating: "Average rating",
    change: "{{change}}% on the period before",
    ratingChange: "{{change}} on the period before",
    first: "Nothing to compare with yet",
    none: "None",
  },
  ms: {
    users: "Pengguna",
    newUsers: "+{{number}} dalam tempoh ini",
    chats: "Sembang",
    guestChats: "Sembang tetamu",
    rating: "Penilaian purata",
    change: "{{change}}% berbanding tempoh sebelumnya",
    ratingChange: "{{change}} berbanding tempoh sebelumnya",
    first: "Belum ada untuk dibandingkan",
    none: "Tiada",
  },
});

export const KeyNumbers = ({ numbers }: { numbers: DashboardNumbers }) => {
  const t = useTexts();
  const { users, newUsers, chats, chatsBefore, guestChats, guestChatsBefore, rating, ratingBefore } = numbers;
  const change = (now: number, before: number) => {
    const grew = growth(now, before);
    return grew === null ? t("first") : t("change", { change: signed(grew) });
  };
  const canCompareRating = rating !== null && ratingBefore !== null;
  const items = [
    { name: t("users"), value: users, note: t("newUsers", { number: newUsers }) },
    { name: t("chats"), value: chats, note: change(chats, chatsBefore) },
    { name: t("guestChats"), value: guestChats, note: change(guestChats, guestChatsBefore) },
    {
      name: t("rating"),
      value: rating,
      decimals: 1,
      note: canCompareRating ? t("ratingChange", { change: signed(rating - ratingBefore, 1) }) : t("first"),
    },
  ];
  return (
    <div className={styles.numbers}>
      {items.map(({ name, value, decimals, note }) => (
        <div key={name}>
          <strong>{value === null ? t("none") : <CountUp value={value} decimals={decimals} />}</strong>
          <span>{name}</span>
          <small>{note}</small>
        </div>
      ))}
    </div>
  );
};
