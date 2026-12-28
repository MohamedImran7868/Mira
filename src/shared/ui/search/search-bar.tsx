import { useEffect, useState } from "react";
import { Icon } from "../icon";
import styles from "./search-bar.module.css";

type Props = { label: string; onSearch: (words: string) => void };

/** Searches a moment after the typing stops. */
export const SearchBar = ({ label, onSearch }: Props) => {
  const [typed, setTyped] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => onSearch(typed.trim()), 300);
    return () => clearTimeout(timer);
  }, [typed, onSearch]);
  return (
    <label className={styles.search}>
      <Icon name="search" size={20} />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={typed}
        maxLength={100}
        onChange={(event) => setTyped(event.target.value)}
      />
    </label>
  );
};
