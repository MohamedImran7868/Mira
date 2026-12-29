import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { AppError } from "@/shared/errors";
import { useCommonTexts } from "@/shared/i18n";
import { Failure } from "../failure";
import { Hills } from "../hills";
import { Logo } from "../logo";
import { Leaves } from "./leaves";
import styles from "./loading.module.css";

/** Something small is on its way. */
export const Loading = () => {
  const t = useCommonTexts();
  return (
    <div className={styles.loading} role="status" aria-label={t("loading")}>
      <Leaves />
    </div>
  );
};

/** Holds the place of a list or a chart until it arrives. */
const LoadingRows = () => {
  const t = useCommonTexts();
  return (
    <div className={styles.rows} role="status" aria-label={t("loading")}>
      <i />
      <i />
      <i />
    </div>
  );
};

/** The whole page is on its way: right after signing in, or when the site opens. */
export const Opening = () => {
  const t = useCommonTexts();
  return (
    <div className={styles.opening} role="status" data-hills>
      <div className={styles.hills}>
        <Hills />
      </div>
      <span className={styles.logo}>
        <Logo size={92} />
      </span>
      <span>{t("opening")}</span>
      <Leaves />
    </div>
  );
};

/** A thin line across the top while the next page is fetched. */
export const PageOnItsWay = () => <div className={styles.bar} aria-hidden="true" />;

type Props<Data> = { query: UseQueryResult<Data, AppError>; children: (data: Data) => ReactNode };

/** Shows what a query found, or that it is loading, or why it failed with a way to try again. */
export const Loaded = <Data,>({ query, children }: Props<Data>) => {
  if (query.data !== undefined) return children(query.data);
  if (query.error) return <Failure error={query.error} onRetry={() => void query.refetch()} />;
  return <LoadingRows />;
};
