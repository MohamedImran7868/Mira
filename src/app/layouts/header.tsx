import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router";
import type { Me } from "@contract/api.ts";
import { HelpButton } from "@/features/get-help";
import { signOut, usePerson } from "@/shared/auth";
import { ENV, PATHS, SITE_NAME } from "@/shared/config";
import { useCommonTexts } from "@/shared/i18n";
import { cn } from "@/shared/lib";
import { savePreferences } from "@/shared/preferences";
import { useTheme } from "@/shared/theme";
import { Avatar, IconButton, Logo } from "@/shared/ui";
import { useFestival } from "../festive/festival";
import styles from "./header.module.css";
import { Menu } from "./menu";
import { useNavigationTexts } from "./navigation";
import { QuickExit } from "./quick-exit";

export const LookButton = () => {
  const t = useNavigationTexts();
  const isNight = useTheme() === "dark";
  return (
    <IconButton
      isRound
      icon={isNight ? "day" : "night"}
      name={t(isNight ? "day" : "night")}
      onClick={() => void savePreferences({ look: isNight ? "day" : "night" })}
    />
  );
};

const EffectsButton = () => {
  const t = useNavigationTexts();
  const { festival, isOn } = useFestival();
  if (!festival) return null;
  return (
    <IconButton
      isRound
      icon={festival === "christmas" ? "snow" : "sparkle"}
      name={t("effects")}
      aria-pressed={isOn}
      onClick={() => void savePreferences({ effects: !isOn })}
    />
  );
};

const pictureOf = (me: Me): string | null => me.picture && `${ENV.supabaseUrl}${me.picture}`;

/** Profile, saved replies and feedback sit under the person's picture. */
const AccountMenu = ({ me }: { me: Me }) => {
  const t = useNavigationTexts();
  const common = useCommonTexts();
  const [isOpen, setIsOpen] = useState(false);
  const place = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!isOpen) return;
    const close = (event: PointerEvent) => {
      if (!place.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [isOpen]);

  return (
    <div className={styles.account} ref={place}>
      <button
        ref={button}
        type="button"
        className={styles.picture}
        aria-expanded={isOpen}
        aria-controls={id}
        aria-label={t("account")}
        onClick={() => setIsOpen(!isOpen)}
      >
        <Avatar name={me.name} picture={pictureOf(me)} />
        {me.newAnswers > 0 && <i className={styles.dot} />}
      </button>
      {isOpen && (
        <div id={id} className={styles.dropdown} onClick={() => setIsOpen(false)}>
          <Link viewTransition to={PATHS.profile}>
            {t("profile")}
          </Link>
          <Link viewTransition to={PATHS.saved}>
            {t("saved")}
          </Link>
          <Link viewTransition to={PATHS.feedback}>
            {t("feedback")}
            {me.newAnswers > 0 && <em>{t("answers", { count: me.newAnswers })}</em>}
          </Link>
          <button type="button" onClick={() => void signOut()}>
            {common("signOut")}
          </button>
        </div>
      )}
    </div>
  );
};

const homeOf = (me: Me | null): string => {
  if (!me) return PATHS.home;
  return me.role === "admin" ? PATHS.admin : PATHS.today;
};

/** The same header on every page. Over a scene it has no menu, so the picture stays clear. */
export const Header = ({ isOverScene }: { isOverScene?: boolean }) => {
  const t = useNavigationTexts();
  const common = useCommonTexts();
  const { me, state } = usePerson();
  const isAdmin = me?.role === "admin";
  return (
    <header className={cn(styles.header, isAdmin && styles.admin)} data-hang>
      <Link viewTransition to={homeOf(me)} className={styles.brand} aria-label={SITE_NAME}>
        <Logo />
        <span translate="no">{SITE_NAME}</span>
      </Link>
      {isOverScene ? <span className={styles.menu} /> : <Menu />}
      {!me && (
        <Link viewTransition to={PATHS.about} className={styles.wide}>
          {t("about")}
        </Link>
      )}
      {state === "guest" && (
        <Link viewTransition to={PATHS.login}>
          {common("signIn")}
        </Link>
      )}
      {isAdmin ? (
        <>
          <LookButton />
          {me.code === "done" && (
            <Link viewTransition to={PATHS.adminAccount} className={styles.picture} aria-label={t("account")}>
              <Avatar name={me.name} picture={pictureOf(me)} />
            </Link>
          )}
        </>
      ) : (
        <>
          <EffectsButton />
          <QuickExit />
          <HelpButton />
          {me && <AccountMenu me={me} />}
        </>
      )}
    </header>
  );
};
