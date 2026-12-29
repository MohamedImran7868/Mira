import { PATHS } from "@/shared/config";
import { defineTexts, useCommonTexts } from "@/shared/i18n";
import { ButtonLink, HillBand, Line, Text, Title } from "@/shared/ui";

const useTexts = defineTexts("guests-paused", {
  en: {
    title: "Guest chat is resting",
    text: "You can still chat with a free account. Support and Get help now are open to everyone.",
    support: "Find support",
  },
  ms: {
    title: "Sembang tetamu sedang berehat",
    text: "Anda masih boleh bersembang dengan akaun percuma. Sokongan dan Dapatkan bantuan terbuka kepada semua.",
    support: "Cari sokongan",
  },
});

export const GuestsPaused = () => {
  const t = useTexts();
  const common = useCommonTexts();
  return (
    <HillBand isWhole>
      <Title>{t("title")}</Title>
      <Text look="lead">{t("text")}</Text>
      <Line>
        <ButtonLink viewTransition to={PATHS.register}>
          {common("createAccount")}
        </ButtonLink>
        <ButtonLink viewTransition to={PATHS.support} variant="quiet">
          {t("support")}
        </ButtonLink>
      </Line>
    </HillBand>
  );
};
