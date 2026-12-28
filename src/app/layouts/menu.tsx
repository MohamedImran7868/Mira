import { NavLink } from "react-router";
import { askToSignUp } from "@/features/ask-to-sign-up";
import { usePerson } from "@/shared/auth";
import { PATHS } from "@/shared/config";
import { cn } from "@/shared/lib";
import styles from "./header.module.css";
import { placesFor, useNavigationTexts } from "./navigation";

/** The main menu: across the top on a computer, along the bottom on a phone. */
export const Menu = ({ isBottom }: { isBottom?: boolean }) => {
  const t = useNavigationTexts();
  const { me, state } = usePerson();
  if (state === "checking" || state === "failed") return <nav className={styles.menu} />;
  return (
    <nav className={cn(isBottom ? styles.tabs : styles.menu)} aria-label={t("main")}>
      {placesFor(me).map(({ key, path, asks }) =>
        asks ? (
          <button key={key} type="button" onClick={() => askToSignUp(asks)}>
            {t(key)}
          </button>
        ) : (
          <NavLink key={key} to={path} end={path === PATHS.admin}>
            {t(key)}
          </NavLink>
        ),
      )}
    </nav>
  );
};
