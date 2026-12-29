import { useNavigate } from "react-router";
import { FormScene } from "@/features/companion";
import { checkNewPassword, NewPasswordField } from "@/features/new-password";
import { callServer, useForm } from "@/shared/api";
import { usePerson } from "@/shared/auth";
import { PATHS } from "@/shared/config";
import { defineTexts } from "@/shared/i18n";
import { Button, ButtonLink, Failure, Fields, Opening, Text, TextField, toast } from "@/shared/ui";

const useTexts = defineTexts("new-password", {
  en: {
    title: "Choose a new password",
    text: "Then you go straight back to your chats.",
    again: "The same password again",
    save: "Save and go on",
    saved: "Your new password is saved",
    expired: "This link no longer works. It may be old, or already used.",
    newLink: "Get a new link",
    code: "Admins change their password in My account, after the code from their phone.",
    toAccount: "Go to My account",
  },
  ms: {
    title: "Pilih kata laluan baharu",
    text: "Selepas itu anda terus kembali ke sembang.",
    again: "Kata laluan yang sama sekali lagi",
    save: "Simpan dan teruskan",
    saved: "Kata laluan baharu anda disimpan",
    expired: "Pautan ini tidak berfungsi lagi. Mungkin sudah lama atau sudah digunakan.",
    newLink: "Dapatkan pautan baharu",
    code: "Pentadbir menukar kata laluan di Akaun saya, selepas kod daripada telefon.",
    toAccount: "Ke Akaun saya",
  },
});

const FIELDS = ["password", "again"] as const;

/** Opens from the link in the reset email, which signs the person in for this. */
export const NewPasswordPage = () => {
  const t = useTexts();
  const navigate = useNavigate();
  const { me, state } = usePerson();
  const form = useForm(FIELDS, {
    check: ({ password, again }) => {
      const weak = checkNewPassword(password);
      return { ...(weak ? { password: weak } : {}), ...(!weak && again !== password ? { again: "not_the_same" } : {}) };
    },
    send: async ({ password }) => {
      await callServer("me", "changePassword", { password });
      toast(t("saved"));
      await navigate(PATHS.today, { replace: true });
    },
  });
  if (state === "checking") return <Opening />;
  const needsCode = me?.role === "admin" && me.code !== "done";
  return (
    <FormScene picture="letterbox" kind="newPassword" title={t("title")} text={t("text")}>
      {!me || needsCode ? (
        <Fields>
          <Text look="lead">{t(needsCode ? "code" : "expired")}</Text>
          <div>
            <ButtonLink viewTransition to={needsCode ? PATHS.adminAccount : PATHS.resetPassword}>
              {t(needsCode ? "toAccount" : "newLink")}
            </ButtonLink>
          </div>
        </Fields>
      ) : (
        <form onSubmit={form.onSubmit} noValidate>
          <Fields>
            <NewPasswordField isReplacing error={form.errors.password} />
            <TextField
              label={t("again")}
              name="again"
              type="password"
              autoComplete="new-password"
              required
              error={form.errors.again}
            />
            <Failure error={form.failure} />
            <div>
              <Button type="submit" isBusy={form.isSending}>
                {t("save")}
              </Button>
            </div>
          </Fields>
        </form>
      )}
    </FormScene>
  );
};
