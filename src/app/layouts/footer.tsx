import { Link } from "react-router";
import { usePerson } from "@/shared/auth";
import { PATHS } from "@/shared/config";
import { useCommonTexts, useLanguage } from "@/shared/i18n";
import { savePreferences } from "@/shared/preferences";
import { Button } from "@/shared/ui";
import styles from "./footer.module.css";
import { LookButton } from "./header";
import { useNavigationTexts } from "./navigation";

/** Guests have no Profile, so they choose the look and the language here. */
const GuestChoices = () => {
  const t = useCommonTexts();
  const isEnglish = useLanguage() === "en";
  return (
    <>
      <Button
        variant="plain"
        lang={isEnglish ? "ms" : "en"}
        onClick={() => void savePreferences({ language: isEnglish ? "ms" : "en" })}
      >
        {t(isEnglish ? "malay" : "english")}
      </Button>
      <LookButton />
    </>
  );
};

export const Footer = () => {
  const t = useNavigationTexts();
  const common = useCommonTexts();
  const { state } = usePerson();
  return (
    <footer className={styles.footer}>
      <Link viewTransition to={PATHS.about}>
        {t("aboutMira")}
      </Link>
      <Link viewTransition to={PATHS.legal}>
        {t("legal")}
      </Link>
      <span>{common("notACounsellor")}</span>
      {state === "guest" && <GuestChoices />}
    </footer>
  );
};
