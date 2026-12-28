import { useCallback, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ActivityLine } from "@/features/console";
import { serverQuery } from "@/shared/api";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { formatTime, formatWhen } from "@/shared/lib";
import { Loaded, Pagination, SearchBar, Text } from "@/shared/ui";
import styles from "./admin-team-page.module.css";

const useTexts = defineTexts("activity-log", {
  en: { label: "Search the activity log", none: "Nothing here yet." },
  ms: { label: "Cari log aktiviti", none: "Belum ada apa-apa di sini." },
});

export const ActivityLog = () => {
  const t = useTexts();
  const language = useLanguage();
  const [shown, setShown] = useState({ search: "", page: 1 });
  const onSearch = useCallback((search: string) => setShown({ search, page: 1 }), []);
  const query = useQuery({ ...serverQuery("admin-team", "activity", shown), placeholderData: keepPreviousData });
  return (
    <>
      <SearchBar label={t("label")} onSearch={onSearch} />
      <Loaded query={query}>
        {(page) => (
          <>
            {page.items.length ? (
              <ol className={styles.log} tabIndex={0} aria-label={t("label")}>
                {page.items.map((activity, index) => (
                  <li key={activity.id} style={{ animationDelay: `${Math.min(index, 8) * 80}ms` }}>
                    <ActivityLine activity={activity} />
                    <Text look="small">
                      {`${formatWhen(activity.at, language)}, ${formatTime(activity.at, language)}`}
                    </Text>
                  </li>
                ))}
              </ol>
            ) : (
              <p>{t("none")}</p>
            )}
            <Pagination page={page} onPage={(next) => setShown({ ...shown, page: next })} />
          </>
        )}
      </Loaded>
    </>
  );
};
