import { useState } from "react";
import { callServer, useForm } from "@/shared/api";
import { defineTexts, useCommonTexts } from "@/shared/i18n";
import { Button, Dialog, Failure, Fields, PlainRow, toast } from "@/shared/ui";
import { checkNewPassword, NewPasswordField } from "./new-password-field";

const useTexts = defineTexts("change-password", {
  en: { password: "Password", change: "Change", title: "Choose a new password", saved: "Your new password is saved" },
  ms: {
    password: "Kata laluan",
    change: "Tukar",
    title: "Pilih kata laluan baharu",
    saved: "Kata laluan baharu anda disimpan",
  },
});

const ChangePassword = ({ onClose }: { onClose: () => void }) => {
  const t = useTexts();
  const common = useCommonTexts();
  const form = useForm(["password"], {
    check: ({ password }) => {
      const weak = checkNewPassword(password);
      return weak ? { password: weak } : {};
    },
    send: async ({ password }) => {
      await callServer("me", "changePassword", { password });
      onClose();
      toast(t("saved"));
    },
  });
  return (
    <Dialog title={t("title")} onClose={onClose}>
      <form onSubmit={form.onSubmit} noValidate>
        <Fields>
          <NewPasswordField isReplacing error={form.errors.password} />
          <Failure error={form.failure} />
          <div>
            <Button type="submit" disabled={form.isSending}>
              {common("save")}
            </Button>
          </div>
        </Fields>
      </form>
    </Dialog>
  );
};

/** A row for someone's own settings page. */
export const PasswordRow = () => {
  const t = useTexts();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <PlainRow title={t("password")}>
      <Button variant="plain" onClick={() => setIsOpen(true)}>
        {t("change")}
      </Button>
      {isOpen && <ChangePassword onClose={() => setIsOpen(false)} />}
    </PlainRow>
  );
};
