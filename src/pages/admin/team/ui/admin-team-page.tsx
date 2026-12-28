import { useState } from "react";
import { useLocation } from "react-router";
import { Console, Halves, Part } from "@/features/console";
import { useServer } from "@/shared/api";
import { defineTexts } from "@/shared/i18n";
import { Button, Loaded, Page } from "@/shared/ui";
import { ActivityLog } from "./activity-log";
import { InviteDialog } from "./invite-dialog";
import { TeamOrbit } from "./team-orbit";
import { TeamTables } from "./team-tables";

const useTexts = defineTexts("admin-team", {
  en: {
    title: "Admins",
    about: "Only super admins see this page.",
    invite: "Invite admin",
    log: "Activity log",
  },
  ms: {
    title: "Pentadbir",
    about: "Hanya pentadbir utama melihat halaman ini.",
    invite: "Jemput pentadbir",
    log: "Log aktiviti",
  },
});

export const AdminTeamPage = () => {
  const t = useTexts();
  // The dashboard's Invite button opens this page with the form ready.
  const { state } = useLocation() as { state: { invite?: boolean } | null };
  const [isInviting, setIsInviting] = useState(state?.invite === true);
  const query = useServer("admin-team", "list", {});
  return (
    <>
      <Console
        title={t("title")}
        about={t("about")}
        actions={<Button onClick={() => setIsInviting(true)}>{t("invite")}</Button>}
      >
        <Halves isTop>
          <Part>
            <Loaded query={query}>{(team) => <TeamOrbit {...team} />}</Loaded>
          </Part>
          <Part title={t("log")}>
            <ActivityLog />
          </Part>
        </Halves>
      </Console>
      {query.data && (
        <Page>
          <TeamTables {...query.data} />
        </Page>
      )}
      {isInviting && <InviteDialog onClose={() => setIsInviting(false)} />}
    </>
  );
};
