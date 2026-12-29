import { useState } from "react";
import type { Invitation, TeamMember } from "@contract/api.ts";
import { useChange } from "@/shared/api";
import { useMe } from "@/shared/auth";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { formatWhen } from "@/shared/lib";
import { Button, Dialog, Failure, Line, Section, Table, Tag, type TagTone, Text, toast } from "@/shared/ui";
import { useAreaSummary } from "./areas";
import { JoinLink } from "./join-link";
import { ManageDialog } from "./manage-dialog";

const useTexts = defineTexts("team-tables", {
  en: {
    team: "The team",
    person: "Person",
    contact: "Phone or email",
    noContact: "Not given",
    canOpen: "Can open",
    role: "Role",
    super: "Super admin",
    admin: "Admin",
    you: "You",
    manage: "Manage",
    manageThis: "Manage {{name}}",
    invitations: "Invitations",
    none: "No invitations yet.",
    email: "Email",
    status: "Status",
    waiting: "Waiting",
    expired: "Expired",
    cancelled: "Cancelled",
    accepted: "Accepted",
    sent: "Sent",
    newLink: "New link",
    newLinkFor: "Make a new link for {{email}}",
    cancel: "Cancel invitation",
    cancelFor: "Cancel invitation of {{email}}",
    ready: "Here is the new link",
    onlyNew: "The link they had before stops working.",
    didCancel: "The invitation is cancelled",
  },
  ms: {
    team: "Pasukan",
    person: "Orang",
    contact: "Telefon atau e-mel",
    noContact: "Tidak diberikan",
    canOpen: "Boleh membuka",
    role: "Peranan",
    super: "Pentadbir utama",
    admin: "Pentadbir",
    you: "Anda",
    manage: "Urus",
    manageThis: "Urus {{name}}",
    invitations: "Jemputan",
    none: "Belum ada jemputan.",
    email: "E-mel",
    status: "Status",
    waiting: "Menunggu",
    expired: "Tamat tempoh",
    cancelled: "Dibatalkan",
    accepted: "Diterima",
    sent: "Dihantar",
    newLink: "Pautan baharu",
    newLinkFor: "Buat pautan baharu untuk {{email}}",
    cancel: "Batal jemputan",
    cancelFor: "Batal jemputan {{email}}",
    ready: "Ini pautan baharu",
    onlyNew: "Pautan mereka yang sebelum ini tidak lagi berfungsi.",
    didCancel: "Jemputan telah dibatalkan",
  },
});

const TONE: Record<Invitation["status"], TagTone> = {
  waiting: "main",
  expired: "soft",
  cancelled: "plain",
  accepted: "plain",
};

const Invitations = ({ invitations }: { invitations: Invitation[] }) => {
  const t = useTexts();
  const language = useLanguage();
  const summary = useAreaSummary();
  const renew = useChange("admin-team", "renewLink", { refresh: [["admin-team", "list"]] });
  const cancel = useChange("admin-team", "cancelInvite", {
    refresh: [["admin-team"]],
    onDone: () => toast(t("didCancel")),
  });
  const actions = ({ id, email, status }: Invitation) =>
    status !== "accepted" && (
      <Line>
        <Button
          variant="plain"
          aria-label={t("newLinkFor", { email })}
          isBusy={renew.isPending && renew.variables.id === id}
          onClick={() => renew.mutate({ id })}
        >
          {t("newLink")}
        </Button>
        {status === "waiting" && (
          <Button
            variant="plain"
            aria-label={t("cancelFor", { email })}
            isBusy={cancel.isPending && cancel.variables.id === id}
            onClick={() => cancel.mutate({ id })}
          >
            {t("cancel")}
          </Button>
        )}
      </Line>
    );
  return (
    <Section title={t("invitations")}>
      <Failure error={renew.error ?? cancel.error} />
      <Table
        label={t("invitations")}
        items={invitations}
        keyOf={({ id }) => id}
        empty={t("none")}
        columns={[
          { title: t("email"), show: ({ email }) => email },
          { title: t("canOpen"), show: ({ areas }) => summary(areas) },
          { title: t("status"), show: ({ status }) => <Tag tone={TONE[status]}>{t(status)}</Tag> },
          { title: t("sent"), show: ({ sentAt }) => formatWhen(sentAt, language) },
          { title: "", show: actions },
        ]}
      />
      {renew.data && (
        <Dialog title={t("ready")} onClose={renew.reset}>
          <JoinLink {...renew.data} />
          <Text look="muted">{t("onlyNew")}</Text>
        </Dialog>
      )}
    </Section>
  );
};

export const TeamTables = ({ members, invitations }: { members: TeamMember[]; invitations: Invitation[] }) => {
  const t = useTexts();
  const me = useMe();
  const summary = useAreaSummary();
  const [managing, setManaging] = useState<string | null>(null);
  // Found again after each change, so the window always shows what is true now.
  const managed = members.find(({ id }) => id === managing);
  return (
    <>
      <Section title={t("team")}>
        <Table
          label={t("team")}
          items={members}
          keyOf={({ id }) => id}
          columns={[
            {
              title: t("person"),
              show: ({ name, email }) => (
                <>
                  <b>{name}</b>
                  <Text look="small">{email}</Text>
                </>
              ),
            },
            { title: t("contact"), show: ({ contact }) => contact || t("noContact") },
            { title: t("canOpen"), show: ({ areas, isSuperAdmin }) => summary(areas, isSuperAdmin) },
            {
              title: t("role"),
              show: ({ isSuperAdmin }) => (
                <Tag tone={isSuperAdmin ? "main" : "soft"}>{t(isSuperAdmin ? "super" : "admin")}</Tag>
              ),
            },
            {
              title: "",
              show: ({ id, name }) =>
                id === me.id ? (
                  t("you")
                ) : (
                  <Button variant="plain" aria-label={t("manageThis", { name })} onClick={() => setManaging(id)}>
                    {t("manage")}
                  </Button>
                ),
            },
          ]}
        />
      </Section>
      <Invitations invitations={invitations} />
      {managed && <ManageDialog member={managed} onClose={() => setManaging(null)} />}
    </>
  );
};
