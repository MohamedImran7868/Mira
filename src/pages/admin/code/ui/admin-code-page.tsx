import { useState } from "react";
import { FormScene } from "@/features/companion";
import { checkCode, CodeField, PhoneSetup } from "@/features/phone-code";
import { callServer, findEmpty, useForm } from "@/shared/api";
import { enterPhoneCode, signOut, useMe, useRefreshMe } from "@/shared/auth";
import { defineTexts, useCommonTexts } from "@/shared/i18n";
import { Button, Failure, Fields, Line, Text, TextField } from "@/shared/ui";

const useTexts = defineTexts("admin-code", {
  en: {
    title: "One more step",
    text: "Admins also prove it with their phone.",
    how: "Open your code app and type the 6 numbers it shows for Mira.",
    goOn: "Continue",
    useBackup: "Use a backup code",
    useApp: "Use my code app",
    backup: "Backup code",
    backupHow: "Type one of the codes you kept. Your old phone stops working for Mira, and you connect a new one next.",
    setUp: "Connect your phone",
  },
  ms: {
    title: "Satu langkah lagi",
    text: "Pentadbir juga perlu mengesahkan dengan telefon.",
    how: "Buka aplikasi kod anda dan taip 6 nombor yang ditunjukkan untuk Mira.",
    goOn: "Teruskan",
    useBackup: "Guna kod sandaran",
    useApp: "Guna aplikasi kod",
    backup: "Kod sandaran",
    backupHow:
      "Taip salah satu kod yang anda simpan. Telefon lama tidak lagi berfungsi untuk Mira, dan anda sambungkan yang baharu selepas ini.",
    setUp: "Sambungkan telefon anda",
  },
});

const EnterCode = ({ onDone }: { onDone: () => Promise<void> }) => {
  const t = useTexts();
  const form = useForm(["code"], {
    check: checkCode,
    send: async ({ code }) => {
      await enterPhoneCode(code.trim());
      await onDone();
    },
  });
  return (
    <form onSubmit={form.onSubmit} noValidate>
      <Fields>
        <Text look="lead">{t("how")}</Text>
        <CodeField error={form.errors.code} isBusy={form.isSending} hasFocus />
        <Failure error={form.failure} />
        <div>
          <Button type="submit" isBusy={form.isSending}>
            {t("goOn")}
          </Button>
        </div>
      </Fields>
    </form>
  );
};

const EnterBackupCode = ({ onDone }: { onDone: () => Promise<void> }) => {
  const t = useTexts();
  const form = useForm(["code"], {
    check: (values) => findEmpty(values, ["code"]),
    send: async ({ code }) => {
      await callServer("account", "useBackupCode", { code });
      await onDone();
    },
  });
  return (
    <form onSubmit={form.onSubmit} noValidate>
      <Fields>
        <Text look="lead">{t("backupHow")}</Text>
        <TextField
          label={t("backup")}
          name="code"
          autoComplete="off"
          required
          maxLength={20}
          error={form.errors.code}
        />
        <Failure error={form.failure} />
        <div>
          <Button type="submit" isBusy={form.isSending}>
            {t("goOn")}
          </Button>
        </div>
      </Fields>
    </form>
  );
};

/** The second step for admins. A new admin connects their phone here first. */
export const AdminCodePage = () => {
  const t = useTexts();
  const common = useCommonTexts();
  const { code } = useMe();
  const refresh = useRefreshMe();
  const [usesBackup, setUsesBackup] = useState(false);
  // Entering the first code already counts, so the page stays until the backup codes are kept.
  const [isSettingUp] = useState(code === "set_up");
  const isSetUp = isSettingUp || code === "set_up";
  return (
    <FormScene picture="phone" kind="code" title={t(isSetUp ? "setUp" : "title")} text={t("text")}>
      {isSetUp ? (
        <PhoneSetup onDone={() => void refresh()} />
      ) : usesBackup ? (
        <EnterBackupCode onDone={refresh} />
      ) : (
        <EnterCode onDone={refresh} />
      )}
      <Line isSpread>
        {!isSetUp && (
          <Button variant="plain" onClick={() => setUsesBackup(!usesBackup)}>
            {t(usesBackup ? "useApp" : "useBackup")}
          </Button>
        )}
        <Button variant="plain" onClick={() => void signOut()}>
          {common("signOut")}
        </Button>
      </Line>
    </FormScene>
  );
};
