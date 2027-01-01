import { useState } from "react";
import { Link } from "react-router";
import { FormScene } from "@/features/companion";
import { callServer, findEmpty, looksLikeEmail, useForm } from "@/shared/api";
import { PATHS } from "@/shared/config";
import { defineTexts } from "@/shared/i18n";
import { Button, Failure, Fields, Line, RobotCheck, Text, TextField } from "@/shared/ui";

const useTexts = defineTexts("reset-password", {
  en: {
    title: "Reset your password",
    text: "It happens to everyone.",
    how: "We'll email you a link to choose a new one.",
    email: "Email",
    send: "Send the link",
    again: "Send it again",
    back: "Back to sign in",
    sent: "If that email has an account, a link is on its way. It works for 50 minutes. Look in your spam folder too.",
  },
  ms: {
    title: "Tetapkan semula kata laluan",
    text: "Semua orang pernah lupa.",
    how: "Kami akan menghantar pautan ke e-mel anda untuk memilih yang baharu.",
    email: "E-mel",
    send: "Hantar pautan",
    again: "Hantar sekali lagi",
    back: "Kembali ke log masuk",
    sent: "Jika e-mel itu mempunyai akaun, pautan sedang dihantar. Ia berfungsi selama 50 minit. Lihat folder spam juga.",
  },
});

const FIELDS = ["email", "robotToken"] as const;

export const ResetPasswordPage = () => {
  const t = useTexts();
  const [sentCount, setSentCount] = useState(0);
  const form = useForm(FIELDS, {
    check: (values) => ({
      ...findEmpty(values, ["email"]),
      ...(values.email && !looksLikeEmail(values.email) ? { email: "not_valid" } : {}),
    }),
    send: async ({ email, robotToken }) => {
      await callServer("account", "reset", { email: email.trim(), robotToken: robotToken || undefined });
      setSentCount((count) => count + 1);
    },
  });
  return (
    <FormScene picture="letterbox" kind="reset" title={t("title")} text={t("text")} sentCount={sentCount}>
      <form onSubmit={form.onSubmit} noValidate>
        <Fields>
          <Text look="lead">{t("how")}</Text>
          <TextField
            label={t("email")}
            name="email"
            type="email"
            autoComplete="email"
            required
            error={form.errors.email}
          />
          <RobotCheck key={form.attempts} />
          <Failure error={form.failure} />
          <div role="status">{sentCount > 0 && <Text>{t("sent")}</Text>}</div>
          <Line isSpread>
            <Button type="submit" isBusy={form.isSending}>
              {t(sentCount ? "again" : "send")}
            </Button>
            <Link viewTransition to={PATHS.login}>
              {t("back")}
            </Link>
          </Line>
        </Fields>
      </form>
    </FormScene>
  );
};
