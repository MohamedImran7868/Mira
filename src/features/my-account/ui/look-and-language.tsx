import { defineTexts, useCommonTexts } from "@/shared/i18n";
import { usePreferences } from "@/shared/preferences";
import { Group, Row, rowControl, Select } from "@/shared/ui";
import { useChoice } from "../model/use-choice";

const useTexts = defineTexts("look-and-language", {
  en: { title: "Look and language", help: "They follow you to every device you sign in on." },
  ms: { title: "Paparan dan bahasa", help: "Pilihan ini mengikut anda ke setiap peranti yang anda gunakan." },
});

export const LookAndLanguage = () => {
  const t = useTexts();
  const common = useCommonTexts();
  const { look, language } = usePreferences();
  const choose = useChoice();
  return (
    <Group isStacked title={t("title")} help={t("help")}>
      <Row title={common("look")}>
        <Select
          className={rowControl}
          value={look}
          options={[
            { value: "day", label: common("lookDay") },
            { value: "night", label: common("lookNight") },
            { value: "device", label: common("lookDevice") },
          ]}
          onChoose={(next) => void choose({ look: next })}
        />
      </Row>
      <Row title={common("language")}>
        <Select
          className={rowControl}
          value={language}
          options={[
            { value: "en", label: common("english") },
            { value: "ms", label: common("malay") },
          ]}
          onChoose={(next) => void choose({ language: next })}
        />
      </Row>
    </Group>
  );
};
