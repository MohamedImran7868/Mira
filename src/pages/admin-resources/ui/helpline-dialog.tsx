import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { CheckedHelpline } from "@contract/api.ts";
import { callServer, findEmpty, LIMITS, useForm } from "@/shared/api";
import { defineTexts, useCommonTexts } from "@/shared/i18n";
import { isAlwaysOpen } from "@/shared/lib";
import { Button, Checkbox, Dialog, Failure, FieldPair, Fields, Row, Rows, Switch, TextField, toast } from "@/shared/ui";
import { closingMinute, fromClock, toClock, WHOLE_DAY } from "../lib/clock-time";

const useTexts = defineTexts("helpline-form", {
  en: {
    add: "Add a helpline",
    edit: "Edit {{name}}",
    name: "Name",
    number: "Number",
    whatsapp: "WhatsApp number",
    optional: "Leave it empty if there is none.",
    aboutEn: "Who it helps, in English",
    aboutMs: "Who it helps, in Bahasa Melayu",
    always: "Open day and night",
    opens: "Opens at",
    closes: "Closes at",
    called: "I called this number and it works",
    done: "The helpline is saved",
  },
  ms: {
    add: "Tambah talian bantuan",
    edit: "Ubah {{name}}",
    name: "Nama",
    number: "Nombor",
    whatsapp: "Nombor WhatsApp",
    optional: "Biarkan kosong jika tiada.",
    aboutEn: "Siapa yang dibantu, dalam bahasa Inggeris",
    aboutMs: "Siapa yang dibantu, dalam Bahasa Melayu",
    always: "Dibuka siang dan malam",
    opens: "Dibuka pada",
    closes: "Ditutup pada",
    called: "Saya telah menghubungi nombor ini dan ia berfungsi",
    done: "Talian bantuan telah disimpan",
  },
});

const FIELDS = ["name", "number", "whatsapp", "aboutEn", "aboutMs", "opens", "closesMinute", "called"] as const;

export const HelplineDialog = ({ helpline, onClose }: { helpline?: CheckedHelpline; onClose: () => void }) => {
  const t = useTexts();
  const common = useCommonTexts();
  const client = useQueryClient();
  const [isAlways, setIsAlways] = useState(!helpline || isAlwaysOpen(helpline));
  const form = useForm(FIELDS, {
    check: (values) => ({
      ...findEmpty(values, ["name", "number", "called"]),
      ...(!isAlways && closingMinute(values.closesMinute) <= fromClock(values.opens)
        ? { closesMinute: "not_valid" }
        : {}),
    }),
    send: async ({ name, number, whatsapp, aboutEn, aboutMs, opens, closesMinute }) => {
      await callServer("admin-resources", "saveHelpline", {
        ...(helpline && { id: helpline.id }),
        name: name.trim(),
        number: number.trim(),
        whatsapp: whatsapp.trim(),
        about: { en: aboutEn.trim(), ms: aboutMs.trim() },
        opensMinute: isAlways ? 0 : fromClock(opens),
        closesMinute: isAlways ? WHOLE_DAY : closingMinute(closesMinute),
      });
      await Promise.all([
        client.invalidateQueries({ queryKey: ["admin-resources", "helplines"] }),
        client.invalidateQueries({ queryKey: ["site", "state"] }),
      ]);
      toast(t("done"));
      onClose();
    },
  });
  return (
    <Dialog
      title={helpline ? t("edit", { name: helpline.name }) : t("add")}
      onClose={onClose}
      actions={
        <Button type="submit" form="helpline" disabled={form.isSending}>
          {common("save")}
        </Button>
      }
    >
      <form id="helpline" onSubmit={form.onSubmit} noValidate>
        <Fields>
          <TextField
            name="name"
            label={t("name")}
            maxLength={LIMITS.name}
            defaultValue={helpline?.name}
            error={form.errors.name}
          />
          <TextField
            name="number"
            type="tel"
            label={t("number")}
            maxLength={LIMITS.phone}
            defaultValue={helpline?.number}
            error={form.errors.number}
          />
          <TextField
            name="whatsapp"
            type="tel"
            label={t("whatsapp")}
            hint={t("optional")}
            maxLength={LIMITS.phone}
            defaultValue={helpline?.whatsapp}
          />
          <TextField name="aboutEn" lang="en" label={t("aboutEn")} maxLength={120} defaultValue={helpline?.about.en} />
          <TextField name="aboutMs" lang="ms" label={t("aboutMs")} maxLength={120} defaultValue={helpline?.about.ms} />
          <Rows>
            <Row title={t("always")}>
              <Switch checked={isAlways} onChange={(event) => setIsAlways(event.target.checked)} />
            </Row>
          </Rows>
          {!isAlways && (
            <FieldPair>
              <TextField
                name="opens"
                type="time"
                required
                label={t("opens")}
                defaultValue={toClock(helpline?.opensMinute ?? 480)}
              />
              <TextField
                name="closesMinute"
                type="time"
                required
                label={t("closes")}
                defaultValue={toClock(helpline?.closesMinute ?? WHOLE_DAY)}
                error={form.errors.closesMinute}
              />
            </FieldPair>
          )}
          <Checkbox name="called" value="yes" label={t("called")} error={form.errors.called} />
          <Failure error={form.failure} />
        </Fields>
      </form>
    </Dialog>
  );
};
