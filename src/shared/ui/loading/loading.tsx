import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { AppError } from "@/shared/errors";
import { useCommonTexts } from "@/shared/i18n";
import { Failure } from "../failure";
import styles from "./loading.module.css";

/** Three leaves that breathe. They wait a moment before they show, so quick pages don't flash. */
export const Loading = () => {
  const t = useCommonTexts();
  return (
    <div className={styles.loading} role="status" aria-label={t("loading")}>
      <i />
      <i />
      <i />
    </div>
  );
};

type Props<Data> = { query: UseQueryResult<Data, AppError>; children: (data: Data) => ReactNode };

/** Shows what a query found, or that it is loading, or why it failed with a way to try again. */
export const Loaded = <Data,>({ query, children }: Props<Data>) => {
  if (query.data !== undefined) return children(query.data);
  if (query.error) return <Failure error={query.error} onRetry={() => void query.refetch()} />;
  return <Loading />;
};
