import { useState } from "react";
import type { ErrorCode } from "@contract/error-codes.ts";
import { defineTexts } from "@/shared/i18n";
import { Button, Checkbox } from "@/shared/ui";
import type { LegalDocument } from "../model/documents";
import { LegalReader } from "./legal-reader";
import styles from "./legal-text.module.css";

const useTexts = defineTexts("consent", {
  en: {
    read: "Please read these before you start.",
    privacy: "Privacy notice",
    terms: "Terms of use",
    agreeTerms: "I'm 18 or older and I agree to the terms of use.",
    agreePrivacy:
      "I've read the privacy notice. I agree that Mira may use what I write, which can include my health, and send it to the services outside Malaysia that the notice lists.",
    guess:
      "Optional: let Mira guess my mood from my chats, so I can see my week. I can turn this off in Profile. Admins see one nameless total, which I can also leave.",
  },
  ms: {
    read: "Sila baca dahulu sebelum bermula.",
    privacy: "Notis privasi",
    terms: "Terma penggunaan",
    agreeTerms: "Saya berumur 18 tahun ke atas dan saya bersetuju dengan terma penggunaan.",
    agreePrivacy:
      "Saya sudah membaca notis privasi. Saya bersetuju Mira menggunakan apa yang saya tulis, termasuk hal kesihatan saya, dan menghantarnya kepada perkhidmatan di luar Malaysia yang disenaraikan dalam notis.",
    guess:
      "Pilihan: benarkan Mira meneka perasaan saya daripada sembang, supaya saya boleh melihat minggu saya. Saya boleh mematikannya di Profil. Pentadbir melihat satu jumlah tanpa nama, dan saya boleh keluar daripadanya.",
  },
});

type Consent = "terms" | "privacy" | "guessMood";
export const CONSENT_FIELDS = ["terms", "privacy", "guessMood"] as const;

/** Both boxes must be ticked. They always start empty. */
export const checkConsent = (values: Record<"terms" | "privacy", string>): Partial<Record<Consent, ErrorCode>> => ({
  ...(values.terms ? {} : { terms: "required" }),
  ...(values.privacy ? {} : { privacy: "required" }),
});

type Props = { errors: Partial<Record<Consent, ErrorCode>>; asksAboutMoods?: boolean };

export const ConsentFields = ({ errors, asksAboutMoods }: Props) => {
  const t = useTexts();
  const [open, setOpen] = useState<LegalDocument | null>(null);
  return (
    <>
      <fieldset className={styles.consent}>
        <legend>{t("read")}</legend>
        <div className={styles.links}>
          <Button variant="plain" onClick={() => setOpen("privacy")}>
            {t("privacy")}
          </Button>
          <Button variant="plain" onClick={() => setOpen("terms")}>
            {t("terms")}
          </Button>
        </div>
        <Checkbox name="terms" label={t("agreeTerms")} error={errors.terms} />
        <Checkbox name="privacy" label={t("agreePrivacy")} error={errors.privacy} />
        {asksAboutMoods && <Checkbox name="guessMood" label={t("guess")} />}
      </fieldset>
      {open && <LegalReader document={open} onClose={() => setOpen(null)} />}
    </>
  );
};
