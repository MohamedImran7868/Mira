import { cn } from "@/shared/lib";
import styles from "./avatar.module.css";

/** The person's picture, or the first letter of their name. */
export const Avatar = ({ name, picture, isBig }: { name: string; picture: string | null; isBig?: boolean }) => (
  <span className={cn(styles.avatar, isBig && styles.big)} aria-hidden="true">
    {picture ? <img src={picture} alt="" /> : ([...name.trim()][0] ?? "M").toUpperCase()}
  </span>
);
