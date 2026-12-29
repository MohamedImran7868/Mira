import { type ReactNode, useEffect, useRef } from "react";
import { Link } from "react-router";
import { PATHS } from "@/shared/config";
import { defineTexts, useCommonTexts, useLanguage } from "@/shared/i18n";
import { usePrefersStill } from "@/shared/lib";
import { savePreferences, usePreferences } from "@/shared/preferences";
import { setOwnSky, useTheme } from "@/shared/theme";
import { ButtonLink, Title } from "@/shared/ui";
import { createHillScene, type HillScene } from "../lib/hill-scene";
import styles from "./home-page.module.css";
import { SceneDrawing } from "./scene-drawing";

const useTexts = defineTexts("home", {
  en: {
    title: "Say it here first.",
    text: "A chatbot for anyone who wants to talk something through without being judged.",
    start: "Start chatting",
    noAccount: "No account needed. For people 18 or older.",
    emergency: "Mira can't replace a counsellor. In an emergency in Malaysia, call 999.",
    pause: "Pause motion",
    play: "Play motion",
    again: "Replay",
    night: "Night",
    day: "Day",
    legal: "Privacy and terms",
    tab: "Someone to talk to",
  },
  ms: {
    title: "Luahkan di sini dahulu.",
    text: "Chatbot untuk sesiapa yang mahu berbual tentang sesuatu tanpa dihakimi.",
    start: "Mula bersembang",
    noAccount: "Tidak perlu akaun. Untuk mereka yang berumur 18 tahun ke atas.",
    emergency: "Mira tidak boleh menggantikan kaunselor. Dalam kecemasan di Malaysia, hubungi 999.",
    pause: "Hentikan gerakan",
    play: "Mainkan gerakan",
    again: "Ulang",
    night: "Malam",
    day: "Siang",
    legal: "Privasi dan terma",
    tab: "Tempat untuk bercerita",
  },
});

/** The first page. The header comes from outside, because it lies on the scene and takes its colours. */
export const HomePage = ({ header }: { header: ReactNode }) => {
  const t = useTexts();
  const common = useCommonTexts();
  const isEnglish = useLanguage() === "en";
  const isNight = useTheme() === "dark";
  const { sceneMoving } = usePreferences();
  const prefersStill = usePrefersStill();
  const isMoving = sceneMoving && !prefersStill;

  const hero = useRef<HTMLDivElement>(null);
  const drawing = useRef<SVGSVGElement>(null);
  const dayBox = useRef<HTMLElement>(null);
  const nightBox = useRef<HTMLElement>(null);
  const scene = useRef<HillScene | null>(null);
  const first = useRef({ isNight });

  useEffect(() => {
    if (!hero.current || !drawing.current || !dayBox.current || !nightBox.current) return;
    setOwnSky(true);
    scene.current = createHillScene({
      svg: drawing.current,
      hero: hero.current,
      dayBox: dayBox.current,
      nightBox: nightBox.current,
      startsAtNight: first.current.isNight,
      isStill: prefersStill,
    });
    return () => {
      setOwnSky(false);
      scene.current?.stop();
    };
  }, [prefersStill]);
  useEffect(() => scene.current?.setNight(isNight), [isNight]);
  useEffect(() => scene.current?.setMoving(isMoving), [isMoving]);

  return (
    <div ref={hero} className={styles.hero}>
      <i ref={dayBox} data-palette="light" hidden />
      <i ref={nightBox} data-palette="dark" hidden />
      <SceneDrawing ref={drawing} />
      {header}
      <main id="page" className={styles.words}>
        <Title tab={t("tab")}>{t("title")}</Title>
        <p>{t("text")}</p>
        <div className={styles.start}>
          <ButtonLink viewTransition to={PATHS.guestChat}>
            {t("start")}
          </ButtonLink>
          <Link viewTransition to={PATHS.register}>
            {common("createAccount")}
          </Link>
        </div>
        <p className={styles.note}>{t("noAccount")}</p>
      </main>
      <footer className={styles.footer}>
        <span>
          {t("emergency")}{" "}
          <Link viewTransition to={PATHS.legal}>
            {t("legal")}
          </Link>
        </span>
        <div>
          <button
            type="button"
            onClick={() => void savePreferences({ sceneMoving: !sceneMoving })}
            disabled={prefersStill}
          >
            {t(isMoving ? "pause" : "play")}
          </button>
          <button
            type="button"
            onClick={() => {
              scene.current?.replay();
              if (!sceneMoving) void savePreferences({ sceneMoving: true });
            }}
            disabled={prefersStill}
          >
            {t("again")}
          </button>
          <button type="button" onClick={() => void savePreferences({ look: isNight ? "day" : "night" })}>
            {t(isNight ? "day" : "night")}
          </button>
          <button
            type="button"
            lang={isEnglish ? "ms" : "en"}
            onClick={() => void savePreferences({ language: isEnglish ? "ms" : "en" })}
          >
            {common(isEnglish ? "malay" : "english")}
          </button>
        </div>
      </footer>
    </div>
  );
};
