import { defineTexts } from "@/shared/i18n";
import { Button, Text, toast } from "@/shared/ui";
import styles from "./admin-team-page.module.css";

const useTexts = defineTexts("join-link", {
  en: {
    emailed: "We emailed it to them. You can also send this link yourself, for example on WhatsApp.",
    notEmailed: "The email couldn't be sent, so send them this link yourself, for example on WhatsApp.",
    rules: "It works once and stops after 24 hours. You can only see it now.",
    copy: "Copy link",
    copied: "The link is copied",
    notCopied: "Select the link and copy it yourself",
  },
  ms: {
    emailed:
      "Kami telah menghantarnya melalui e-mel. Anda juga boleh menghantar pautan ini sendiri, contohnya melalui WhatsApp.",
    notEmailed: "E-mel tidak dapat dihantar, jadi hantar pautan ini sendiri, contohnya melalui WhatsApp.",
    rules: "Ia berfungsi sekali sahaja dan tamat selepas 24 jam. Anda hanya boleh melihatnya sekarang.",
    copy: "Salin pautan",
    copied: "Pautan telah disalin",
    notCopied: "Pilih pautan dan salin sendiri",
  },
});

/** The link that lets someone join. It is never shown again. */
export const JoinLink = ({ link, emailed }: { link: string; emailed: boolean }) => {
  const t = useTexts();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast(t("copied"));
    } catch {
      toast(t("notCopied"));
    }
  };
  return (
    <>
      <p>{t(emailed ? "emailed" : "notEmailed")}</p>
      <div className={styles.link}>
        <code tabIndex={0}>{link}</code>
        <Button onClick={() => void copy()}>{t("copy")}</Button>
      </div>
      <Text look="muted">{t("rules")}</Text>
    </>
  );
};
