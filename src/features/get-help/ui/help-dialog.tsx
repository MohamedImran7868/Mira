import { useServer, useSiteState } from "@/shared/api";
import { usePerson } from "@/shared/auth";
import { PATHS } from "@/shared/config";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { formatHours, telLink } from "@/shared/lib";
import { ButtonLink, Dialog } from "@/shared/ui";
import { closeHelp, useHelpOpen } from "../model/help-dialog";
import styles from "./help-dialog.module.css";

const WORLDWIDE = "findahelpline.com";

const useTexts = defineTexts("get-help", {
  en: {
    title: "You can talk to someone now",
    danger: "In immediate danger, call",
    fromCard: "From your support card",
    call: "Call {{who}}",
    helps: "What helps: {{list}}.",
    outside: "Outside Malaysia:",
    more: "More on Support",
  },
  ms: {
    title: "Anda boleh bercakap dengan seseorang sekarang",
    danger: "Dalam bahaya sekarang, hubungi",
    fromCard: "Daripada kad sokongan anda",
    call: "Hubungi {{who}}",
    helps: "Yang membantu: {{list}}.",
    outside: "Di luar Malaysia:",
    more: "Lagi di Sokongan",
  },
});

/** The person's own card. It stays out of the way until it has loaded, so the numbers never wait for it. */
const MyCard = () => {
  const t = useTexts();
  const { data: card } = useServer("keepsakes", "card", {});
  if (!card || !(card.who || card.note || card.helps.length)) return null;
  return (
    <section className={styles.card}>
      <h3>{t("fromCard")}</h3>
      {card.who && (
        <p>
          {card.phone ? <a href={telLink(card.phone)}>{t("call", { who: card.who })}</a> : t("call", { who: card.who })}
        </p>
      )}
      {card.helps.length > 0 && <p>{t("helps", { list: card.helps.join(", ") })}</p>}
      {card.note && <p>{card.note}</p>}
    </section>
  );
};

const Help = () => {
  const t = useTexts();
  const language = useLanguage();
  const { helplines } = useSiteState();
  const { me } = usePerson();
  return (
    <Dialog
      title={t("title")}
      onClose={closeHelp}
      actions={
        <ButtonLink viewTransition to={PATHS.support} variant="quiet" onClick={closeHelp}>
          {t("more")}
        </ButtonLink>
      }
    >
      <p className={styles.danger}>
        {t("danger")} <a href="tel:999">999</a>
      </p>
      {me?.role === "user" && !me.needsConsent && <MyCard />}
      <ul className={styles.lines}>
        {helplines.map((line) => (
          <li key={line.id}>
            <span>
              {line.name}
              <small>{formatHours(line, language)}</small>
            </span>
            <a href={telLink(line.number)}>{line.number}</a>
          </li>
        ))}
      </ul>
      <p>
        {t("outside")}{" "}
        <a href={`https://${WORLDWIDE}`} target="_blank" rel="noopener noreferrer">
          {WORLDWIDE}
        </a>
      </p>
    </Dialog>
  );
};

export const HelpDialog = () => (useHelpOpen() ? <Help /> : null);
