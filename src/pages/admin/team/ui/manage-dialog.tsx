import { useState } from "react";
import type { TeamMember } from "@contract/api.ts";
import { useChange } from "@/shared/api";
import { defineTexts } from "@/shared/i18n";
import { Button, ConfirmDialog, Dialog, Failure, Text, toast } from "@/shared/ui";
import styles from "./admin-team-page.module.css";
import { AreaSwitches } from "./areas";

const useTexts = defineTexts("manage-admin", {
  en: {
    choose: "Choose what {{name}} can open.",
    superOpens: "{{name}} is a super admin, so they can open everything.",
    stays: "Resources they added stay on the site if you remove them.",
    makeSuper: "Make super admin",
    undoSuper: "Make normal admin",
    remove: "Remove admin",
    makeTitle: "Make {{name}} a super admin?",
    makeText: "They can then invite and remove admins, change the settings and see the security page.",
    undoTitle: "Make {{name}} a normal admin?",
    undoText: "They can then only open what you choose for them.",
    removeTitle: "Remove {{name}} from the team?",
    removeText: "They lose access right away and their admin account is deleted. You can invite them again later.",
    madeSuper: "{{name}} is a super admin now",
    undidSuper: "{{name}} is a normal admin now",
    removed: "{{name}} is removed",
  },
  ms: {
    choose: "Pilih apa yang boleh dibuka oleh {{name}}.",
    superOpens: "{{name}} ialah pentadbir utama, jadi mereka boleh membuka semuanya.",
    stays: "Bahan yang mereka tambah kekal di laman ini jika anda mengeluarkan mereka.",
    makeSuper: "Jadikan pentadbir utama",
    undoSuper: "Jadikan pentadbir biasa",
    remove: "Keluarkan pentadbir",
    makeTitle: "Jadikan {{name}} pentadbir utama?",
    makeText: "Mereka boleh menjemput dan mengeluarkan pentadbir, mengubah tetapan dan melihat halaman keselamatan.",
    undoTitle: "Jadikan {{name}} pentadbir biasa?",
    undoText: "Mereka hanya boleh membuka apa yang anda pilih untuk mereka.",
    removeTitle: "Keluarkan {{name}} daripada pasukan?",
    removeText:
      "Mereka hilang akses serta-merta dan akaun pentadbir mereka dipadam. Anda boleh menjemput mereka semula nanti.",
    madeSuper: "{{name}} kini pentadbir utama",
    undidSuper: "{{name}} kini pentadbir biasa",
    removed: "{{name}} telah dikeluarkan",
  },
});

export const ManageDialog = ({ member, onClose }: { member: TeamMember; onClose: () => void }) => {
  const t = useTexts();
  const { id, isSuperAdmin } = member;
  const name = member.name || member.email;
  const [asking, setAsking] = useState<"super" | "remove" | null>(null);
  const saveAreas = useChange("admin-team", "saveAreas", { refresh: [["admin-team"]] });
  const setSuper = useChange("admin-team", "setSuper", {
    refresh: [["admin-team"]],
    onDone: () => {
      toast(t(isSuperAdmin ? "undidSuper" : "madeSuper", { name }));
      onClose();
    },
  });
  const remove = useChange("admin-team", "remove", {
    refresh: [["admin-team"]],
    onDone: () => {
      toast(t("removed", { name }));
      onClose();
    },
  });

  if (asking === "super") {
    return (
      <ConfirmDialog
        title={t(isSuperAdmin ? "undoTitle" : "makeTitle", { name })}
        action={t(isSuperAdmin ? "undoSuper" : "makeSuper")}
        isBusy={setSuper.isPending}
        error={setSuper.error}
        onConfirm={() => setSuper.mutate({ id, isSuperAdmin: !isSuperAdmin })}
        onClose={onClose}
      >
        <p>{t(isSuperAdmin ? "undoText" : "makeText")}</p>
      </ConfirmDialog>
    );
  }
  if (asking === "remove") {
    return (
      <ConfirmDialog
        title={t("removeTitle", { name })}
        action={t("remove")}
        isBusy={remove.isPending}
        error={remove.error}
        onConfirm={() => remove.mutate({ id })}
        onClose={onClose}
      >
        <p>{t("removeText")}</p>
      </ConfirmDialog>
    );
  }
  return (
    <Dialog
      title={name}
      onClose={onClose}
      actions={
        <>
          <Button variant="quiet" onClick={() => setAsking("super")}>
            {t(isSuperAdmin ? "undoSuper" : "makeSuper")}
          </Button>
          <Button variant="danger" className={styles.danger} onClick={() => setAsking("remove")}>
            {t("remove")}
          </Button>
        </>
      }
    >
      <p>{t(isSuperAdmin ? "superOpens" : "choose", { name })}</p>
      {!isSuperAdmin && (
        <AreaSwitches
          areas={saveAreas.isPending ? saveAreas.variables.areas : member.areas}
          isBusy={saveAreas.isPending}
          onChange={(areas) => saveAreas.mutate({ id, areas })}
        />
      )}
      <Failure error={saveAreas.error} />
      <Text look="muted">{t("stays")}</Text>
    </Dialog>
  );
};
