import { useNavigate, useSearchParams } from "react-router";
import { FormScene } from "@/features/form-scene";
import { checkNewPassword, NewPasswordField } from "@/features/new-password";
import { callServer, findEmpty, LIMITS, useForm, useServer } from "@/shared/api";
import { startSession } from "@/shared/auth";
import { PATHS } from "@/shared/config";
import { defineTexts } from "@/shared/i18n";
import { Button, Failure, FieldPair, Fields, HillBand, Loaded, Text, TextField, Title } from "@/shared/ui";

const useTexts = defineTexts("admin-join", {
  en: {
    title: "Welcome to the team",
    invited: "{{name}} invited you to help look after Mira.",
    invitedByTeam: "You're invited to help look after Mira.",
    name: "Name",
    contact: "Phone or email",
    contactHint: "Other admins see this",
    next: "Next, you connect a code app on your phone. This link works once and stops 24 hours after it was made.",
    create: "Create my admin account",
    invitation: "Admin invitation",
    askAgain: "Ask the person who invited you for a new link.",
  },
  ms: {
    title: "Selamat datang ke pasukan",
    invited: "{{name}} menjemput anda membantu menjaga Mira.",
    invitedByTeam: "Anda dijemput membantu menjaga Mira.",
    name: "Nama",
    contact: "Telefon atau e-mel",
    contactHint: "Pentadbir lain melihat ini",
    next: "Selepas ini, anda menyambungkan aplikasi kod pada telefon. Pautan ini berfungsi sekali dan tamat 24 jam selepas dibuat.",
    create: "Buka akaun pentadbir saya",
    invitation: "Jemputan pentadbir",
    askAgain: "Minta pautan baharu daripada orang yang menjemput anda.",
  },
});

const FIELDS = ["name", "password", "contact"] as const;

const JoinForm = ({ token, invitedBy }: { token: string; invitedBy: string }) => {
  const t = useTexts();
  const navigate = useNavigate();
  const form = useForm(FIELDS, {
    check: (values) => {
      const weak = checkNewPassword(values.password);
      return { ...findEmpty(values, ["name"]), ...(weak ? { password: weak } : {}) };
    },
    send: async ({ name, password, contact }) => {
      await startSession(await callServer("account", "acceptInvitation", { token, name, password, contact }));
      await navigate(PATHS.adminCode, { replace: true });
    },
  });
  return (
    <FormScene
      picture="tree"
      kind="join"
      title={t("title")}
      text={invitedBy ? t("invited", { name: invitedBy }) : t("invitedByTeam")}
    >
      <form onSubmit={form.onSubmit} noValidate>
        <Fields>
          <FieldPair>
            <TextField
              label={t("name")}
              name="name"
              autoComplete="given-name"
              required
              maxLength={LIMITS.name}
              error={form.errors.name}
            />
            <NewPasswordField error={form.errors.password} />
          </FieldPair>
          <TextField
            label={t("contact")}
            hint={t("contactHint")}
            name="contact"
            maxLength={LIMITS.contact}
            error={form.errors.contact}
          />
          <Text look="muted">{t("next")}</Text>
          <Failure error={form.failure} />
          <div>
            <Button type="submit" disabled={form.isSending}>
              {t("create")}
            </Button>
          </div>
        </Fields>
      </form>
    </FormScene>
  );
};

export const AdminJoinPage = () => {
  const t = useTexts();
  const token = useSearchParams()[0].get("token") ?? "";
  const invitation = useServer("account", "invitation", { token });
  if (invitation.data) return <JoinForm token={token} invitedBy={invitation.data.invitedBy} />;
  return (
    <HillBand isWhole>
      <Title>{t("invitation")}</Title>
      <Loaded query={invitation}>{() => null}</Loaded>
      {invitation.error?.code === "link_expired" && <Text look="lead">{t("askAgain")}</Text>}
    </HillBand>
  );
};
