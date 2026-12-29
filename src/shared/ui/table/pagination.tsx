import type { Page } from "@contract/api.ts";
import { useCommonTexts } from "@/shared/i18n";
import { Button } from "../button";
import styles from "./pagination.module.css";

type Props = { page: Pick<Page<unknown>, "page" | "total" | "pageSize">; onPage: (page: number) => void };

export const Pagination = ({ page: { page, total, pageSize }, onPage }: Props) => {
  const t = useCommonTexts();
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  return (
    <nav className={styles.pages} aria-label={t("pageOf", { page, pages })}>
      <Button variant="quiet" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        {t("previousPage")}
      </Button>
      <span>{t("pageOf", { page, pages })}</span>
      <Button variant="quiet" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        {t("nextPage")}
      </Button>
    </nav>
  );
};
