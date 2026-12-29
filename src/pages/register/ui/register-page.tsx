import { useState } from "react";
import { Link } from "react-router";
import { FormScene } from "@/features/companion";
import { checkConsent, ConsentFields } from "@/features/legal";
import { checkNewPassword, NewPasswordField } from "@/features/new-password";
import { callServer, findEmpty, LIMITS, looksLikeEmail, useForm } from "@/shared/api";
import { PATHS } from "@/shared/config";
import { defineTexts, useCommonTexts, useLanguage } from "@/shared/i18n";
import { readPreferences } from "@/shared/preferences";
import { Button, ButtonLink, Failure, FieldPair, Fields, Line, RobotCheck, Text, TextField } from "@/shared/ui";

const useTexts = defineTexts("register", {
  en: {
    title: "Create your account",
    text: "Free. Your guest chat can come with you.",
    name: "Name",
    nameHint: "What Mira calls you",
    email: "Email",
    haveOne: "Already have an account?",
    sentTitle: "Check your email",
    sentText: "Open the link we sent to {{email}}. Then come back here and sign in.",
    notThere: "Nothing there after a few minutes? Look in your spam folder. Signing in offers to send it again.",
  },
  ms: {
    title: "Buka akaun anda",
    text: "Percuma. Sembang tetamu anda boleh ikut bersama.",
    name: "Nama",
    nameHint: "Panggilan Mira untuk anda",
    email: "E-mel",
    haveOne: "Sudah ada akaun?",
    sentTitle: "Semak e-mel anda",
    sentText: "Buka pautan yang kami hantar ke {{email}}. Kemudian kembali ke sini dan log masuk.",
    notThere: "Tiada selepas beberapa minit? Lihat folder spam. Semasa log masuk, anda boleh minta ia dihantar lagi.",
  },
});

const FIELDS = ["name", "password", "email", "terms", "privacy", "guessMood", "robotToken"] as const;

export const RegisterPage = () => {
  const t = useTexts();
  const common = useCommonTexts();
  const language = useLanguage();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useForm(FIELDS, {
    check: (values) => {
      const weak = checkNewPassword(values.password);
      return {
        ...findEmpty(values, ["name", "email"]),
        ...(values.email && !looksLikeEmail(values.email) ? { email: "not_valid" as const } : {}),
        ...(weak ? { password: weak } : {}),
        ...checkConsent(values),
      };
    },
    send: async ({ name, password, email, guessMood, robotToken }) => {
      const { look, pip, effects, sceneMoving } = readPreferences();
      await callServer("account", "register", {
        name: name.trim(),
        email: email.trim(),
        password,
        language,
        agreed: true,
        guessMood: Boolean(guessMood),
        look,
        pip,
        effects,
        sceneMoving,
        robotToken: robotToken || undefined,
      });
      setSentTo(email.trim());
    },
  });

  if (sentTo) {
    return (
      <FormScene picture="letterbox" kind="reset" title={t("sentTitle")} text={common("notACounsellor")} sentCount={1}>
        <Fields>
          <Text look="lead">{t("sentText", { email: sentTo })}</Text>
          <Text look="muted">{t("notThere")}</Text>
          <Line>
            <ButtonLink viewTransition to={PATHS.login}>
              {common("signIn")}
            </ButtonLink>
          </Line>
        </Fields>
      </FormScene>
    );
  }
  return (
    <FormScene picture="tree" kind="register" title={t("title")} text={t("text")}>
      <form onSubmit={form.onSubmit} noValidate>
        <Fields>
          <FieldPair>
            <TextField
              label={t("name")}
              hint={t("nameHint")}
              name="name"
              autoComplete="given-name"
              required
              maxLength={LIMITS.name}
              error={form.errors.name}
            />
            <NewPasswordField error={form.errors.password} />
          </FieldPair>
          <TextField
            label={t("email")}
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={LIMITS.email}
            error={form.errors.email}
          />
          <ConsentFields errors={form.errors} asksAboutMoods />
          <RobotCheck key={form.attempts} />
          <Failure error={form.failure} />
          <Line isSpread>
            <Button type="submit" isBusy={form.isSending}>
              {common("createAccount")}
            </Button>
            <Line>
              <Text as="span">{t("haveOne")}</Text>
              <Link viewTransition to={PATHS.login}>
                {common("signIn")}
              </Link>
            </Line>
          </Line>
        </Fields>
      </form>
    </FormScene>
  );
};
