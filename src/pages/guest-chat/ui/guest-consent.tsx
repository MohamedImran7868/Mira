import { Link } from "react-router";
import { changeGuestChat } from "@/features/chat-messages";
import { FormScene } from "@/features/companion";
import { checkConsent, CONSENT_FIELDS, ConsentFields } from "@/features/legal";
import { useForm } from "@/shared/api";
import { PATHS } from "@/shared/config";
import { defineTexts } from "@/shared/i18n";
import { Button, Fields, Text } from "@/shared/ui";

const useTexts = defineTexts("guest-consent", {
  en: {
    title: "Before you chat",
    text: "Mira won't save this chat. It goes when you close the tab.",
    start: "Start chatting",
    notReady: "Not ready?",
    support: "Support",
    open: "and Get help now are open to you without this.",
  },
  ms: {
    title: "Sebelum bersembang",
    text: "Mira tidak menyimpan sembang ini. Ia hilang apabila anda menutup tab.",
    start: "Mula bersembang",
    notReady: "Belum bersedia?",
    support: "Sokongan",
    open: "dan Dapatkan bantuan terbuka kepada anda tanpa ini.",
  },
});

export const GuestConsent = () => {
  const t = useTexts();
  const form = useForm(CONSENT_FIELDS, {
    check: checkConsent,
    send: async () => changeGuestChat({ agreed: true }),
  });
  return (
    <FormScene picture="bench" kind="guest" title={t("title")} text={t("text")}>
      <form onSubmit={form.onSubmit} noValidate>
        <Fields>
          <ConsentFields errors={form.errors} />
          <div>
            <Button type="submit">{t("start")}</Button>
          </div>
          <Text>
            {t("notReady")}{" "}
            <Link viewTransition to={PATHS.support}>
              {t("support")}
            </Link>{" "}
            {t("open")}
          </Text>
        </Fields>
      </form>
    </FormScene>
  );
};
