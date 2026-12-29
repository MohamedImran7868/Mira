import { PATHS } from "@/shared/config";
import { defineTexts, useCommonTexts } from "@/shared/i18n";
import { createStore } from "@/shared/lib";
import { ButtonLink, Dialog } from "@/shared/ui";

const useTexts = defineTexts("ask-to-sign-up", {
  en: {
    newChat: "New chats need an account",
    today: "Today needs an account",
    mood: "Mood needs an account",
    limit: "That's all your guest messages for today",
    save: "Saving a reply needs an account",
    free: "It's free. You can keep several chats, come back to them later and see how your week felt.",
    bring: "You can bring your guest chat with you.",
    notNow: "Not now",
  },
  ms: {
    newChat: "Sembang baharu memerlukan akaun",
    today: "Hari Ini memerlukan akaun",
    mood: "Perasaan memerlukan akaun",
    limit: "Itu semua mesej tetamu anda untuk hari ini",
    save: "Menyimpan jawapan memerlukan akaun",
    free: "Percuma. Anda boleh menyimpan beberapa sembang, kembali kepadanya nanti dan melihat bagaimana minggu anda.",
    bring: "Anda boleh membawa sembang tetamu anda bersama.",
    notNow: "Bukan sekarang",
  },
});

type Reason = "newChat" | "today" | "mood" | "limit" | "save";
const asking = createStore<Reason | null>(null);

/** Tells a guest what an account adds. Never call it after a crisis reply. */
export const askToSignUp = (reason: Reason): void => asking.set(reason);

export const SignUpDialog = () => {
  const t = useTexts();
  const common = useCommonTexts();
  const reason = asking.use();
  if (!reason) return null;
  const close = () => asking.set(null);
  return (
    <Dialog
      title={t(reason)}
      onClose={close}
      closeLabel={t("notNow")}
      actions={
        <>
          <ButtonLink viewTransition to={PATHS.register} onClick={close}>
            {common("createAccount")}
          </ButtonLink>
          <ButtonLink viewTransition to={PATHS.login} variant="quiet" onClick={close}>
            {common("signIn")}
          </ButtonLink>
        </>
      }
    >
      <p>{t("free")}</p>
      <p>{t("bring")}</p>
    </Dialog>
  );
};
