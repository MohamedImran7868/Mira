import { useState } from "react";
import { Link } from "react-router";
import { FormScene } from "@/features/companion";
import { callServer, findEmpty, looksLikeEmail, useForm } from "@/shared/api";
import { signIn } from "@/shared/auth";
import { PATHS } from "@/shared/config";
import { toAppError, useErrorText } from "@/shared/errors";
import { defineTexts, useCommonTexts } from "@/shared/i18n";
import { Button, Failure, Fields, Line, RobotCheck, Text, TextField, toast } from "@/shared/ui";

const useTexts = defineTexts("login", {
  en: {
    title: "Welcome back",
    text: "Your chats are where you left them.",
    email: "Email",
    password: "Password",
    forgot: "Forgot your password?",
    newHere: "New here?",
    guest: "Chat as a guest",
    resend: "Send the link again",
    sent: "If that email is waiting to be confirmed, a new link is on its way.",
  },
  ms: {
    title: "Selamat kembali",
    text: "Sembang anda masih di tempat yang sama.",
    email: "E-mel",
    password: "Kata laluan",
    forgot: "Lupa kata laluan?",
    newHere: "Baru di sini?",
    guest: "Sembang sebagai tetamu",
    resend: "Hantar pautan sekali lagi",
    sent: "Jika e-mel itu menunggu pengesahan, pautan baharu sedang dihantar.",
  },
});

const FIELDS = ["email", "password", "robotToken"] as const;

export const LoginPage = () => {
  const t = useTexts();
  const common = useCommonTexts();
  const errorText = useErrorText();
  const [email, setEmail] = useState("");
  // Signing in changes who is here, and the routes lead on from there.
  const form = useForm(FIELDS, {
    check: (values) => ({
      ...findEmpty(values, ["email", "password"]),
      ...(values.email && !looksLikeEmail(values.email) ? { email: "not_valid" } : {}),
    }),
    send: ({ email, password, robotToken }) => signIn(email.trim(), password, robotToken || undefined),
  });
  const resend = async () => {
    try {
      await callServer("account", "resend", { email: email.trim() });
      toast(t("sent"));
    } catch (error) {
      toast(errorText(toAppError(error).code));
    }
  };
  return (
    <FormScene picture="cottage" kind="signIn" title={t("title")} text={t("text")}>
      <form onSubmit={form.onSubmit} noValidate>
        <Fields>
          <TextField
            label={t("email")}
            name="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={form.errors.email}
          />
          <TextField
            label={t("password")}
            name="password"
            type="password"
            autoComplete="current-password"
            required
            error={form.errors.password}
          />
          <RobotCheck key={form.attempts} />
          <Failure error={form.failure} />
          {form.failure?.code === "email_not_confirmed" && (
            <Button variant="quiet" onClick={() => void resend()}>
              {t("resend")}
            </Button>
          )}
          <Line isSpread>
            <Button type="submit" isBusy={form.isSending}>
              {common("signIn")}
            </Button>
            <Link viewTransition to={PATHS.resetPassword}>
              {t("forgot")}
            </Link>
          </Line>
          <Line>
            <Text as="span">{t("newHere")}</Text>
            <Link viewTransition to={PATHS.register}>
              {common("createAccount")}
            </Link>
            <Link viewTransition to={PATHS.guestChat}>
              {t("guest")}
            </Link>
          </Line>
        </Fields>
      </form>
    </FormScene>
  );
};
