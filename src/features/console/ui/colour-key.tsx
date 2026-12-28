import type { ReactNode } from "react";
import styles from "./colour-key.module.css";

type Item = { name: ReactNode; colour: string };

/** Says which colour is which. */
export const ColourKey = ({ items }: { items: Item[] }) => (
  <ul className={styles.key}>
    {items.map(({ name, colour }) => (
      <li key={colour}>
        <i style={{ background: colour }} />
        {name}
      </li>
    ))}
  </ul>
);
