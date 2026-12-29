import { useChange, useServer } from "@/shared/api";
import { defineTexts } from "@/shared/i18n";
import { Button, Failure, Loaded, Table, Tag, Text, toast } from "@/shared/ui";
import { useKindTexts } from "./kinds";

const useTexts = defineTexts("deleted-resources", {
  en: {
    about: "Bring anything back within 30 days. After that it's gone for good.",
    none: "Nothing here. Deleted resources stay for 30 days.",
    title: "Title",
    kind: "Type",
    by: "Deleted by",
    left: "Time left",
    days_one: "{{count}} day",
    days_other: "{{count}} days",
    back: "Bring back",
    backThis: "Bring back {{title}}",
    isBack: "{{title}} is back",
  },
  ms: {
    about: "Kembalikan apa-apa dalam masa 30 hari. Selepas itu ia hilang selama-lamanya.",
    none: "Tiada apa-apa di sini. Bahan yang dipadam disimpan selama 30 hari.",
    title: "Tajuk",
    kind: "Jenis",
    by: "Dipadam oleh",
    left: "Masa tinggal",
    days_other: "{{count}} hari",
    back: "Kembalikan",
    backThis: "Kembalikan {{title}}",
    isBack: "{{title}} telah dikembalikan",
  },
});

const SOON = 7;

export const DeletedResources = () => {
  const t = useTexts();
  const kindName = useKindTexts();
  const query = useServer("admin-resources", "deleted", {});
  const restore = useChange("admin-resources", "restore", { refresh: [["admin-resources"], ["site", "reads"]] });
  return (
    <>
      <Text look="lead">{t("about")}</Text>
      <Failure error={restore.error} />
      <Loaded query={query}>
        {(items) => (
          <Table
            label={t("about")}
            items={items}
            keyOf={({ id }) => id}
            empty={t("none")}
            columns={[
              { title: t("title"), show: ({ title }) => <b>{title}</b> },
              { title: t("kind"), show: ({ kind }) => kindName(kind) },
              { title: t("by"), show: ({ deletedBy }) => deletedBy },
              {
                title: t("left"),
                show: ({ daysLeft }) => (
                  <Tag tone={daysLeft < SOON ? "warning" : "plain"}>{t("days", { count: daysLeft })}</Tag>
                ),
              },
              {
                title: "",
                show: ({ id, title }) => (
                  <Button
                    variant="plain"
                    aria-label={t("backThis", { title })}
                    isBusy={restore.isPending && restore.variables.id === id}
                    onClick={() => restore.mutate({ id }, { onSuccess: () => toast(t("isBack", { title })) })}
                  >
                    {t("back")}
                  </Button>
                ),
              },
            ]}
          />
        )}
      </Loaded>
    </>
  );
};
