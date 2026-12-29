import { useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router";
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
  const { pathname } = useLocation();
  const menu = useRef<HTMLElement>(null);
  const isReady = me !== null || state === "guest";
  // On a narrow screen the menu slides sideways. The page someone is on should never be out of sight.
  useEffect(() => {
    const bar = menu.current;
    const here = bar?.querySelector<HTMLElement>("[aria-current]");
    if (!bar || !here) return;
    // Also after zooming or turning the phone.
    const watch = new ResizeObserver(() => {
      bar.scrollLeft = here.offsetLeft - bar.offsetLeft - (bar.clientWidth - here.offsetWidth) / 2;
    });
    watch.observe(bar);
    return () => watch.disconnect();
  }, [pathname, isReady]);
  // An admin without a code can't open any of these yet.
  const isLocked = me?.role === "admin" && me.code !== "done";
  if (state === "checking" || state === "failed" || isLocked) {
    // Keeps its room in the header, so nothing jumps once it is known who is here.
    return isBottom ? null : <span className={styles.menu} />;
  }
  return (
    <nav ref={menu} className={cn(isBottom ? styles.tabs : styles.menu)} aria-label={t("main")}>
      {placesFor(me).map(({ key, path, asks }) =>
        asks ? (
          <button key={key} type="button" onClick={() => askToSignUp(asks)}>
            {t(key)}
          </button>
        ) : (
          <NavLink viewTransition key={key} to={path} end={path === PATHS.admin}>
            {t(key)}
          </NavLink>
        ),
      )}
    </nav>
  );
};
