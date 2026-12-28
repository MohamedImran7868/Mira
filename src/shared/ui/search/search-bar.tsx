import { useEffect, useRef, useState } from "react";
import { Icon } from "../icon";
import styles from "./search-bar.module.css";

type Props = { label: string; onSearch: (words: string) => void };

/** Searches a moment after the typing stops. */
export const SearchBar = ({ label, onSearch }: Props) => {
  const [typed, setTyped] = useState("");
  const searched = useRef("");
  useEffect(() => {
    const words = typed.trim();
    if (words === searched.current) return;
    const timer = setTimeout(() => {
      searched.current = words;
      onSearch(words);
    }, 300);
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
