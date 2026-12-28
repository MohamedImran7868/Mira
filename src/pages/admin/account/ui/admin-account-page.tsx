import { useState } from "react";
import { AboutMe, LookAndLanguage, PersonBand } from "@/features/my-account";
import { PasswordRow } from "@/features/new-password";
import { BackupCodes } from "@/features/phone-code";
import { useChange } from "@/shared/api";
import { signOut, useMe } from "@/shared/auth";
import { defineTexts, useCommonTexts } from "@/shared/i18n";
import { Button, ConfirmDialog, Dialog, Group, Groups, Page, PlainRow, Tag, toast } from "@/shared/ui";
import styles from "./admin-account-page.module.css";

const useTexts = defineTexts("admin-account", {
  en: {
    super: "Super admin",
    admin: "Admin",
    signingIn: "Signing in",
    signingInHelp: "Your password, then a code from your phone.",
    code: "Code from your phone",
    codeNote: "Asked each time you sign in.",
    on: "On",
    backup: "Backup codes",
    backupNote: "For when you lose your phone.",
    makeNew: "Make new ones",
    makeTitle: "Make new backup codes?",
    makeText: "The codes you kept before stop working.",
    leaving: "Leaving the team",
    leavingHelp: "Resources and helplines you added stay on the site.",
    remove: "Delete account",
    removeTitle: "Delete your admin account?",
    removeText: "You lose access right away. Another super admin can invite you again.",
    removed: "Your account is deleted",
  },
  ms: {
    super: "Pentadbir utama",
    admin: "Pentadbir",
    signingIn: "Log masuk",
    signingInHelp: "Kata laluan anda, kemudian kod daripada telefon.",
    code: "Kod daripada telefon anda",
    codeNote: "Diminta setiap kali anda log masuk.",
    on: "Hidup",
    backup: "Kod sandaran",
    backupNote: "Apabila telefon anda hilang.",
    makeNew: "Buat yang baharu",
    makeTitle: "Buat kod sandaran baharu?",
    makeText: "Kod yang anda simpan sebelum ini tidak lagi berfungsi.",
    leaving: "Meninggalkan pasukan",
    leavingHelp: "Bahan dan talian bantuan yang anda tambah kekal di laman ini.",
    remove: "Padam akaun",
    removeTitle: "Padam akaun pentadbir anda?",
    removeText: "Anda hilang akses serta-merta. Pentadbir utama lain boleh menjemput anda semula.",
    removed: "Akaun anda dipadam",
  },
});

export const AdminAccountPage = () => {
  const t = useTexts();
  const common = useCommonTexts();
  const { isSuperAdmin } = useMe();
  const [asking, setAsking] = useState<"codes" | "remove" | null>(null);
  const close = () => setAsking(null);
  const makeCodes = useChange("me", "makeBackupCodes");
  const remove = useChange("me", "deleteAccount", {
    onDone: () => {
      toast(t("removed"));
      void signOut();
    },
  });
  const closeCodes = () => {
    makeCodes.reset();
    close();
  };
  return (
    <div className={styles.page}>
      <PersonBand about={t(isSuperAdmin ? "super" : "admin")} />
      <Page>
        <AboutMe>
          {(about) => (
            <Groups>
              {about}
              <LookAndLanguage />
              <Group isStacked title={t("signingIn")} help={t("signingInHelp")}>
                <PasswordRow />
                <PlainRow title={t("code")} note={t("codeNote")}>
                  <Tag>{t("on")}</Tag>
                </PlainRow>
                <PlainRow title={t("backup")} note={t("backupNote")}>
                  <Button variant="plain" onClick={() => setAsking("codes")}>
                    {t("makeNew")}
                  </Button>
                </PlainRow>
              </Group>
              <Group isStacked title={t("leaving")} help={t("leavingHelp")}>
                <PlainRow title={t("remove")}>
                  <Button variant="danger" onClick={() => setAsking("remove")}>
                    {common("delete")}
                  </Button>
                </PlainRow>
              </Group>
            </Groups>
          )}
        </AboutMe>
        <Button variant="quiet" onClick={() => void signOut()}>
          {common("signOut")}
        </Button>
      </Page>
      {asking === "codes" &&
        (makeCodes.data ? (
          <Dialog title={t("backup")} onClose={closeCodes}>
            <BackupCodes codes={makeCodes.data.codes} onDone={closeCodes} />
          </Dialog>
        ) : (
          <ConfirmDialog
            title={t("makeTitle")}
            action={t("makeNew")}
            isBusy={makeCodes.isPending}
            error={makeCodes.error}
            onConfirm={() => makeCodes.mutate({})}
            onClose={closeCodes}
          >
            <p>{t("makeText")}</p>
          </ConfirmDialog>
        ))}
      {asking === "remove" && (
        <ConfirmDialog
          title={t("removeTitle")}
          action={t("remove")}
          isBusy={remove.isPending}
          error={remove.error}
          onConfirm={() => remove.mutate({})}
          onClose={close}
        >
          <p>{t("removeText")}</p>
        </ConfirmDialog>
      )}
    </div>
  );
};
