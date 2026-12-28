import { checkConsent, CONSENT_FIELDS, ConsentFields } from "@/features/legal";
import { callServer, useForm } from "@/shared/api";
import { signOut, useMe, useRefreshMe } from "@/shared/auth";
import { defineTexts, useCommonTexts, useLanguage } from "@/shared/i18n";
import { Button, Failure, Fields, Line, Page, Text, Title } from "@/shared/ui";

const useTexts = defineTexts("consent-page", {
  en: {
    title: "Before you go on, {{name}}",
    text: "Our privacy notice and terms are new. Your chats are where you left them.",
    agree: "Agree and go on",
  },
  ms: {
    title: "Sebelum teruskan, {{name}}",
    text: "Notis privasi dan terma kami baharu. Sembang anda masih ada.",
    agree: "Setuju dan teruskan",
  },
});

/** Shown at sign-in until the person agrees to the current notice and terms. */
export const ConsentPage = () => {
  const t = useTexts();
  const common = useCommonTexts();
  const language = useLanguage();
  const refresh = useRefreshMe();
  const { name } = useMe();
  const form = useForm(CONSENT_FIELDS, {
    check: checkConsent,
    send: async ({ guessMood }) => {
      await callServer("me", "agree", { language, guessMood: Boolean(guessMood) });
      await refresh();
    },
  });
  return (
    <Page width="narrow">
      <Title>{t("title", { name })}</Title>
      <Text look="lead">{t("text")}</Text>
      <form onSubmit={form.onSubmit} noValidate>
        <Fields>
          <ConsentFields errors={form.errors} asksAboutMoods />
          <Failure error={form.failure} />
          <Line>
            <Button type="submit" disabled={form.isSending}>
              {t("agree")}
            </Button>
            <Button variant="plain" onClick={() => void signOut()}>
              {common("signOut")}
            </Button>
          </Line>
        </Fields>
      </form>
    </Page>
  );
};
