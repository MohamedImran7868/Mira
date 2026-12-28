import { useCallback, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { LibraryItem } from "@contract/api.ts";
import { serverQuery, useChange } from "@/shared/api";
import { defineTexts, useCommonTexts, useLanguage } from "@/shared/i18n";
import { Button, ConfirmDialog, Line, Loaded, Pagination, SearchBar, Table, Tag, toast } from "@/shared/ui";
import { useKindTexts } from "./kinds";
import { ResourceDialog } from "./resource-dialog";

const useTexts = defineTexts("resource-list", {
  en: {
    list: "Resources",
    searchLabel: "Search by title",
    title: "Title",
    kind: "Type",
    contact: "Contact",
    noContact: "None",
    live: "Live",
    draft: "Draft",
    empty: "Empty",
    none: "No resources yet. Add the first one.",
    editThis: "Edit {{title}}",
    deleteThis: "Delete {{title}}",
    deleteTitle: "Delete {{title}}?",
    deleteText: "It leaves the Support page now. You can bring it back within 30 days.",
    deleted: "Deleted. You can bring it back for 30 days.",
  },
  ms: {
    list: "Bahan",
    searchLabel: "Cari tajuk",
    title: "Tajuk",
    kind: "Jenis",
    contact: "Hubungan",
    noContact: "Tiada",
    live: "Diterbitkan",
    draft: "Draf",
    empty: "Kosong",
    none: "Belum ada bahan. Tambah yang pertama.",
    editThis: "Ubah {{title}}",
    deleteThis: "Padam {{title}}",
    deleteTitle: "Padam {{title}}?",
    deleteText: "Ia hilang daripada halaman Sokongan sekarang. Anda boleh mengembalikannya dalam masa 30 hari.",
    deleted: "Dipadam. Anda boleh mengembalikannya selama 30 hari.",
  },
});

export const ResourceList = () => {
  const t = useTexts();
  const common = useCommonTexts();
  const kindName = useKindTexts();
  const language = useLanguage();
  const [shown, setShown] = useState({ search: "", page: 1 });
  const [editing, setEditing] = useState<LibraryItem | null>(null);
  const [deleting, setDeleting] = useState<LibraryItem | null>(null);
  const onSearch = useCallback((search: string) => setShown({ search, page: 1 }), []);
  const query = useQuery({ ...serverQuery("admin-resources", "list", shown), placeholderData: keepPreviousData });
  const remove = useChange("admin-resources", "remove", {
    refresh: [["admin-resources"], ["site", "reads"]],
    onDone: () => {
      toast(t("deleted"));
      setDeleting(null);
    },
  });
  const titleOf = (item: LibraryItem) => item[language].title || item.en.title || item.ms.title;
  const state = ({ title, live }: LibraryItem["en"]) => (
    <Tag tone={live ? "main" : title ? "soft" : "plain"}>{t(live ? "live" : title ? "draft" : "empty")}</Tag>
  );
  return (
    <>
      <SearchBar label={t("searchLabel")} onSearch={onSearch} />
      <Loaded query={query}>
        {(page) => (
          <>
            <Table
              label={t("list")}
              items={page.items}
              keyOf={({ id }) => id}
              empty={shown.search ? undefined : t("none")}
              columns={[
                { title: t("title"), show: (item) => <b>{titleOf(item)}</b> },
                { title: t("kind"), show: ({ kind }) => kindName(kind) },
                { title: t("contact"), show: ({ contact }) => contact || t("noContact") },
                { title: common("english"), show: ({ en }) => state(en) },
                { title: common("malay"), show: ({ ms }) => state(ms) },
                {
                  title: "",
                  show: (item) => (
                    <Line>
                      <Button
                        variant="plain"
                        aria-label={t("editThis", { title: titleOf(item) })}
                        onClick={() => setEditing(item)}
                      >
                        {common("edit")}
                      </Button>
                      <Button
                        variant="plain"
                        aria-label={t("deleteThis", { title: titleOf(item) })}
                        onClick={() => setDeleting(item)}
                      >
                        {common("delete")}
                      </Button>
                    </Line>
                  ),
                },
              ]}
            />
            <Pagination page={page} onPage={(next) => setShown({ ...shown, page: next })} />
          </>
        )}
      </Loaded>
      {editing && <ResourceDialog item={editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <ConfirmDialog
          title={t("deleteTitle", { title: titleOf(deleting) })}
          action={common("delete")}
          isBusy={remove.isPending}
          error={remove.error}
          onConfirm={() => remove.mutate({ id: deleting.id })}
          onClose={() => setDeleting(null)}
        >
          <p>{t("deleteText")}</p>
        </ConfirmDialog>
      )}
    </>
  );
};
