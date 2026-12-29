import type { Settings } from "@contract/api.ts";
import { Part } from "@/features/console";
import { LIMITS } from "@/shared/api";
import { defineTexts } from "@/shared/i18n";
import { Text } from "@/shared/ui";
import styles from "./admin-settings-page.module.css";

const useTexts = defineTexts("reply-share", {
  en: {
    title: "Share of the free AI replies",
    about: "About {{total}} replies a day. Drag to choose how many are kept for guests.",
    label: "Replies a day for guests",
    guests: "for guests",
    users: "for users",
    enough: "Enough for {{guests}} guests and {{users}} users who use every message they get.",
  },
  ms: {
    title: "Bahagian jawapan AI percuma",
    about: "Kira-kira {{total}} jawapan sehari. Seret untuk memilih berapa banyak disimpan untuk tetamu.",
    label: "Jawapan sehari untuk tetamu",
    guests: "untuk tetamu",
    users: "untuk pengguna",
    enough: "Cukup untuk {{guests}} tetamu dan {{users}} pengguna yang menggunakan setiap mesej mereka.",
  },
});

type Props = { settings: Settings; onChange: (guestPool: number) => void };

/** One slider that splits the day's free replies between guests and users. */
export const ReplyShare = ({ settings: { guestPool, guestDaily, userDaily }, onChange }: Props) => {
  const t = useTexts();
  const total = LIMITS.freeRepliesPerDay;
  const forUsers = total - guestPool;
  return (
    <div className={styles.share}>
      <Part title={t("title")}>
        <Text look="muted">{t("about", { total })}</Text>
        <div className={styles.split} aria-hidden="true">
          <i style={{ flexGrow: guestPool }} />
          <i style={{ flexGrow: forUsers }} />
        </div>
        <input
          type="range"
          min={0}
          max={total}
          step={20}
          value={guestPool}
          aria-label={t("label")}
          onChange={(event) => onChange(event.target.valueAsNumber)}
        />
        <div className={styles.sides}>
          <span>
            <b>{guestPool}</b> {t("guests")}
          </span>
          <span>
            <b>{forUsers}</b> {t("users")}
          </span>
        </div>
        <Text look="lead">
          {t("enough", { guests: Math.floor(guestPool / guestDaily), users: Math.floor(forUsers / userDaily) })}
        </Text>
      </Part>
    </div>
  );
};
