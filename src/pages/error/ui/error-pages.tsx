import { useRouteError } from "react-router";
import { Pip } from "@/features/companion";
import { PATHS } from "@/shared/config";
import { defineTexts } from "@/shared/i18n";
import { Button, ButtonLink, HillBand, Line, Text, Title } from "@/shared/ui";
import styles from "./error-pages.module.css";

const useTexts = defineTexts("error-pages", {
  en: {
    lost: "This page isn't here",
    lostWhy: "It was moved, removed, or the link has a typo.",
    home: "Go to Home",
    support: "Find support",
    crashed: "This page stopped working",
    crashedWhy: "It's not something you did. Loading it again usually helps. Get help now is still here:",
    reload: "Load it again",
    call: "In an emergency, call 999. To talk to someone, call Befrienders KL on 03-7627 2929.",
  },
  ms: {
    lost: "Halaman ini tiada di sini",
    lostWhy: "Ia sudah dipindahkan, dibuang, atau pautannya tersalah taip.",
    home: "Ke halaman utama",
    support: "Cari sokongan",
    crashed: "Halaman ini berhenti berfungsi",
    crashedWhy: "Ini bukan salah anda. Biasanya memuatkannya semula membantu. Bantuan masih ada di sini:",
    reload: "Muat semula",
    call: "Dalam kecemasan, hubungi 999. Untuk bercakap dengan seseorang, hubungi Befrienders KL di 03-7627 2929.",
  },
});

export const NotFoundPage = () => {
  const t = useTexts();
  return (
    <HillBand isWhole>
      <div className={styles.lost}>
        <Pip place="free" />
        <Title>{t("lost")}</Title>
        <Text look="lead">{t("lostWhy")}</Text>
        <Line>
          <ButtonLink viewTransition to={PATHS.home}>
            {t("home")}
          </ButtonLink>
          <ButtonLink viewTransition to={PATHS.support} variant="quiet">
            {t("support")}
          </ButtonLink>
        </Line>
      </div>
    </HillBand>
  );
};

/** After a new version goes live, an open tab can ask for a file that is gone. One reload fixes that. */
const isOldVersion = (error: unknown): boolean =>
  error instanceof TypeError && /dynamically imported module|importing a module/i.test(error.message);

const RELOADED = "mira-reloaded-at";
const reloadOnce = (): boolean => {
  const last = Number(sessionStorage.getItem(RELOADED));
  if (Date.now() - last < 60_000) return false;
  sessionStorage.setItem(RELOADED, String(Date.now()));
  location.reload();
  return true;
};

export const PageCrashed = () => {
  const t = useTexts();
  const error = useRouteError();
  if (isOldVersion(error) && reloadOnce()) return null;
  return (
    <main className={styles.crashed}>
      <Title>{t("crashed")}</Title>
      <Text look="lead">{t("crashedWhy")}</Text>
      <Text>{t("call")}</Text>
      <Button onClick={() => location.reload()}>{t("reload")}</Button>
    </main>
  );
};
