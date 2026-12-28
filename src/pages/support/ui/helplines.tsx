import type { Ref } from "react";
import type { Helpline } from "@contract/api.ts";
import { useSiteState } from "@/shared/api";
import { defineTexts, useCommonTexts, useLanguage } from "@/shared/i18n";
import {
  closesAt,
  cn,
  isAlwaysOpen,
  isOpenNow,
  minuteOfDay,
  opensAt,
  telLink,
  useClock,
  whatsappLink,
} from "@/shared/lib";
import { ButtonAnchor, IconButton, Line, Text, toast } from "@/shared/ui";
import styles from "./support-page.module.css";

const WORLDWIDE = "https://findahelpline.com";
const WHATSAPP = "WhatsApp";

const useTexts = defineTexts("helplines", {
  en: {
    title: "Talk to a person",
    always: "Open now, day and night",
    until: "Open now, until {{time}}",
    opens: "Opens at {{time}}",
    copy: "Copy the number for {{name}}",
    copied: "Copied",
    notCopied: "Your browser didn't allow copying",
    call: "Call {{name}}",
    outside: "Outside Malaysia?",
    find: "Find a helpline near you",
  },
  ms: {
    title: "Bercakap dengan seseorang",
    always: "Dibuka sekarang, siang dan malam",
    until: "Dibuka sekarang, hingga {{time}}",
    opens: "Dibuka pada {{time}}",
    copy: "Salin nombor {{name}}",
    copied: "Disalin",
    notCopied: "Pelayar anda tidak membenarkan salinan",
    call: "Hubungi {{name}}",
    outside: "Di luar Malaysia?",
    find: "Cari talian bantuan berdekatan anda",
  },
});

const HelplineCard = ({ line, isOpen }: { line: Helpline; isOpen: boolean }) => {
  const t = useTexts();
  const common = useCommonTexts();
  const language = useLanguage();
  const hours = () => {
    if (!isOpen) return t("opens", { time: opensAt(line, language) });
    return isAlwaysOpen(line) ? t("always") : t("until", { time: closesAt(line, language) });
  };
  const copy = () =>
    navigator.clipboard.writeText(line.number).then(
      () => toast(t("copied")),
      () => toast(t("notCopied")),
    );
  return (
    <article className={cn(styles.line, !isOpen && styles.shut)}>
      <p className={styles.open}>
        <i />
        {hours()}
      </p>
      <h3>{line.name}</h3>
      <p className={styles.about}>{line.about[language]}</p>
      <div className={styles.number}>
        <b>{line.number}</b>
        <IconButton icon="copy" name={t("copy", { name: line.name })} onClick={() => void copy()} />
      </div>
      <Line>
        <ButtonAnchor href={telLink(line.number)} aria-label={t("call", { name: line.name })}>
          {common("call")}
        </ButtonAnchor>
        {line.whatsapp && (
          <ButtonAnchor variant="quiet" href={whatsappLink(line.whatsapp)} target="_blank" rel="noopener noreferrer">
            {WHATSAPP}
          </ButtonAnchor>
        )}
      </Line>
    </article>
  );
};

/** Open ones come first. */
export const Helplines = ({ ref }: { ref: Ref<HTMLElement> }) => {
  const t = useTexts();
  const { helplines } = useSiteState();
  const now = minuteOfDay(useClock());
  const sorted = helplines
    .map((line) => ({ line, isOpen: isOpenNow(line, now) }))
    .sort((a, b) => Number(b.isOpen) - Number(a.isOpen));
  return (
    <section ref={ref} className={styles.reads} style={{ marginTop: 0 }}>
      <h2 tabIndex={-1}>{t("title")}</h2>
      <div className={styles.lines}>
        {sorted.map(({ line, isOpen }) => (
          <HelplineCard key={line.id} line={line} isOpen={isOpen} />
        ))}
      </div>
      <Text look="muted">
        {t("outside")}{" "}
        <a href={WORLDWIDE} target="_blank" rel="noopener noreferrer">
          {t("find")}
        </a>
      </Text>
    </section>
  );
};
