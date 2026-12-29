import { useState } from "react";
import type { CheckedHelpline } from "@contract/api.ts";
import { useChange, useServer } from "@/shared/api";
import { defineTexts, useCommonTexts, useLanguage } from "@/shared/i18n";
import { formatHours, formatWhen } from "@/shared/lib";
import { Button, Failure, Line, Loaded, Table, Tag, Text, toast } from "@/shared/ui";
import styles from "./admin-resources-page.module.css";
import { HelplineDialog } from "./helpline-dialog";

const useTexts = defineTexts("helpline-list", {
  en: {
    about: "A change here reaches Get help now, Support and the crisis reply at once.",
    add: "Add a helpline",
    line: "Helpline",
    number: "Number",
    hours: "Hours",
    checked: "Last checked",
    checkedBy: "{{when}} by {{who}}",
    due: "Check due",
    mark: "Mark as checked",
    markThis: "Mark {{name}} as checked",
    editThis: "Edit {{name}}",
    marked: "{{name}} is marked as checked",
    note: "Call the number before you mark it. Mira asks again after three months.",
  },
  ms: {
    about: "Perubahan di sini terus sampai ke Dapatkan bantuan, Sokongan dan jawapan krisis.",
    add: "Tambah talian bantuan",
    line: "Talian bantuan",
    number: "Nombor",
    hours: "Waktu",
    checked: "Terakhir disemak",
    checkedBy: "{{when}} oleh {{who}}",
    due: "Perlu disemak",
    mark: "Tanda sudah disemak",
    markThis: "Tanda {{name}} sudah disemak",
    editThis: "Ubah {{name}}",
    marked: "{{name}} ditanda sudah disemak",
    note: "Hubungi nombor itu sebelum menandanya. Mira akan bertanya lagi selepas tiga bulan.",
  },
});

export const HelplineList = () => {
  const t = useTexts();
  const common = useCommonTexts();
  const language = useLanguage();
  const query = useServer("admin-resources", "helplines", {});
  const [editing, setEditing] = useState<CheckedHelpline | "new" | null>(null);
  const mark = useChange("admin-resources", "markChecked", { refresh: [["admin-resources", "helplines"]] });
  const showChecked = ({ checkedOn, checkedBy, checkDue }: CheckedHelpline) => (
    <Line>
      <span>
        {checkedBy
          ? t("checkedBy", { when: formatWhen(checkedOn, language), who: checkedBy })
          : formatWhen(checkedOn, language)}
      </span>
      {checkDue && <Tag tone="warning">{t("due")}</Tag>}
    </Line>
  );
  const showButtons = (line: CheckedHelpline) => (
    <Line>
      {line.checkDue && (
        <Button
          variant="plain"
          aria-label={t("markThis", { name: line.name })}
          isBusy={mark.isPending && mark.variables.id === line.id}
          onClick={() => mark.mutate({ id: line.id }, { onSuccess: () => toast(t("marked", { name: line.name })) })}
        >
          {t("mark")}
        </Button>
      )}
      <Button variant="plain" aria-label={t("editThis", { name: line.name })} onClick={() => setEditing(line)}>
        {common("edit")}
      </Button>
    </Line>
  );
  return (
    <>
      <Line isSpread>
        <Text look="lead">{t("about")}</Text>
        <Button variant="quiet" onClick={() => setEditing("new")}>
          {t("add")}
        </Button>
      </Line>
      <Failure error={mark.error} />
      <Loaded query={query}>
        {(lines) => (
          <Table
            label={t("line")}
            items={lines}
            keyOf={({ id }) => id}
            columns={[
              { title: t("line"), show: ({ name }) => <b>{name}</b> },
              { title: t("number"), show: ({ number }) => <b className={styles.number}>{number}</b> },
              { title: t("hours"), show: (line) => formatHours(line, language) },
              { title: t("checked"), show: showChecked },
              { title: "", show: showButtons },
            ]}
          />
        )}
      </Loaded>
      <Text look="muted">{t("note")}</Text>
      {editing && (
        <HelplineDialog helpline={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />
      )}
    </>
  );
};
