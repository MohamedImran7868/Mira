import { useEffect } from "react";
import { Outlet, ScrollRestoration, useNavigation } from "react-router";
import { SignUpDialog } from "@/features/ask-to-sign-up";
import { HelpDialog } from "@/features/get-help";
import { useSiteState } from "@/shared/api";
import { useSession } from "@/shared/auth";
import { useLanguage } from "@/shared/i18n";
import { Opening, PageOnItsWay, Toaster } from "@/shared/ui";
import { FestiveEffects } from "../festive/festive-effects";
import styles from "./root-layout.module.css";
import { useNavigationTexts } from "./navigation";

const Notice = () => {
  const { notice } = useSiteState();
  const language = useLanguage();
  const t = useNavigationTexts();
  const text = notice[language] || notice.en || notice.ms;
  if (!text) return null;
  return (
    <p className={styles.notice} role="region" aria-label={t("notice")}>
      {text}
    </p>
  );
};

/** What every page shares, whoever is using it. */
export const RootLayout = () => {
  const session = useSession();
  const t = useNavigationTexts();
  const isMoving = useNavigation().state !== "idle";
  useEffect(() => {
    document.getElementById("root")?.setAttribute("data-ready", "");
  }, []);
  return (
    <>
      <a href="#page" className={styles.skip}>
        {t("skip")}
      </a>
      {isMoving && <PageOnItsWay />}
      <Notice />
      {session.state === "checking" ? <Opening /> : <Outlet />}
      <HelpDialog />
      <SignUpDialog />
      <Toaster />
      <FestiveEffects />
      <div className={styles.orbs} aria-hidden="true">
        <i className={styles.sun} />
        <i className={styles.moon} />
      </div>
      <ScrollRestoration />
    </>
  );
};
