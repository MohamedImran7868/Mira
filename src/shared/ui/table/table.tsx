import type { ReactNode } from "react";
import { useCommonTexts } from "@/shared/i18n";
import styles from "./table.module.css";

type Column<Item> = { title: string; show: (item: Item) => ReactNode };
type Props<Item> = {
  label: string;
  items: Item[];
  columns: Column<Item>[];
  keyOf: (item: Item) => string | number;
  empty?: string;
};

/** Rows on a computer. On a phone each row becomes a small list with the titles in front. */
export const Table = <Item,>({ label, items, columns, keyOf, empty }: Props<Item>) => {
  const t = useCommonTexts();
  if (!items.length) return <p className={styles.empty}>{empty ?? t("nothingFound")}</p>;
  return (
    <table className={styles.table} aria-label={label}>
      <thead>
        <tr>
          {columns.map(({ title }, index) => (
            <th key={index} scope="col">
              {title}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={keyOf(item)}>
            {columns.map(({ title, show }, index) => (
              <td key={index} data-title={title}>
                <div>{show(item)}</div>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};
