import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Area } from "@contract/api.ts";
import { callServer, LIMITS, looksLikeEmail, useForm } from "@/shared/api";
import { defineTexts } from "@/shared/i18n";
import { Button, Dialog, Failure, Fields, TextField } from "@/shared/ui";
import { AreaSwitches } from "./areas";
import { JoinLink } from "./join-link";

const useTexts = defineTexts("invite", {
  en: {
    title: "Invite an admin",
    email: "Their email",
    areas: "What they can open",
    send: "Make the invitation",
    ready: "The invitation is ready",
  },
  ms: {
    title: "Jemput pentadbir",
    email: "E-mel mereka",
    areas: "Apa yang boleh mereka buka",
    send: "Buat jemputan",
    ready: "Jemputan sudah sedia",
  },
});

export const InviteDialog = ({ onClose }: { onClose: () => void }) => {
  const t = useTexts();
  const client = useQueryClient();
  const [areas, setAreas] = useState<Area[]>(["feedback", "resources"]);
  const [made, setMade] = useState<{ link: string; emailed: boolean } | null>(null);
  const form = useForm(["email"], {
    check: ({ email }) => ({ email: looksLikeEmail(email) ? undefined : email.trim() ? "not_valid" : "required" }),
    send: async ({ email }) => {
      setMade(await callServer("admin-team", "invite", { email: email.trim(), areas }));
      void client.invalidateQueries({ queryKey: ["admin-team"] });
    },
  });
  if (made) {
    return (
      <Dialog title={t("ready")} onClose={onClose}>
        <JoinLink {...made} />
      </Dialog>
    );
  }
  return (
    <Dialog
      title={t("title")}
      onClose={onClose}
      actions={
        <Button type="submit" form="invite" disabled={form.isSending}>
          {t("send")}
        </Button>
      }
    >
      <form id="invite" onSubmit={form.onSubmit} noValidate>
        <Fields>
          <TextField
            name="email"
            type="email"
            label={t("email")}
            maxLength={LIMITS.email}
            autoComplete="off"
            error={form.errors.email}
            autoFocus
          />
          <h3>{t("areas")}</h3>
          <AreaSwitches areas={areas} onChange={setAreas} />
          <Failure error={form.failure} />
        </Fields>
      </form>
    </Dialog>
  );
};
