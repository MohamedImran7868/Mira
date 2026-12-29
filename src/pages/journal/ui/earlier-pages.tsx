import { useState } from "react";
import type { JournalPage } from "@contract/api.ts";
import { useChange, useServer } from "@/shared/api";
import { defineTexts, useCommonTexts, useLanguage } from "@/shared/i18n";
import { formatDay } from "@/shared/lib";
import { Button, ConfirmDialog, Dialog, Loaded, MoodFace, Pagination, Text, toast, useMoodName } from "@/shared/ui";
import styles from "./journal-page.module.css";

const useTexts = defineTexts("earlier-pages", {
  en: {
    none: "Pages you keep show up here.",
    remove: "Delete this page",
    removeTitle: "Delete this page?",
    removeText: "{{day}}. It can't be brought back.",
    removed: "Deleted",
  },
  ms: {
    none: "Halaman yang anda simpan akan muncul di sini.",
    remove: "Padam halaman ini",
    removeTitle: "Padam halaman ini?",
    removeText: "{{day}}. Ia tidak boleh dikembalikan.",
    removed: "Dipadam",
  },
});

const OpenPage = ({ page, day, onClose }: { page: JournalPage; day: string; onClose: () => void }) => {
  const t = useTexts();
  const common = useCommonTexts();
  const nameOf = useMoodName();
  const [isRemoving, setIsRemoving] = useState(false);
  const remove = useChange("journal", "remove", {
    refresh: [["journal"]],
    onDone: () => {
      onClose();
      toast(t("removed"));
    },
  });
  if (isRemoving) {
    return (
      <ConfirmDialog
        title={t("removeTitle")}
        action={common("delete")}
        isBusy={remove.isPending}
        error={remove.error}
        onConfirm={() => remove.mutate({ id: page.id })}
        onClose={onClose}
      >
        <p>{t("removeText", { day })}</p>
      </ConfirmDialog>
    );
  }
  return (
    <Dialog
      title={day}
      onClose={onClose}
      actions={
        <Button variant="danger" onClick={() => setIsRemoving(true)}>
          {t("remove")}
        </Button>
      }
    >
      {page.mood && (
        <p className={styles.felt}>
          <MoodFace mood={page.mood} size={30} />
          {nameOf(page.mood)}
        </p>
      )}
      <p className={styles.body}>{page.body}</p>
    </Dialog>
  );
};

export const EarlierPages = () => {
  const t = useTexts();
  const language = useLanguage();
  const [page, setPage] = useState(1);
  const [opened, setOpened] = useState<JournalPage | null>(null);
  const dayName = ({ day }: JournalPage) =>
    formatDay(day, language, { weekday: "long", day: "numeric", month: "long" });
  return (
    <>
      <Loaded query={useServer("journal", "list", { page })}>
        {(found) =>
          found.items.length ? (
            <>
              <div className={styles.leaves}>
                {found.items.map((entry) => (
                  <button key={entry.id} type="button" className={styles.leaf} onClick={() => setOpened(entry)}>
                    {entry.mood && <MoodFace mood={entry.mood} size={34} />}
                    <b>{dayName(entry)}</b>
                    <span>{entry.body}</span>
                  </button>
                ))}
              </div>
              <Pagination page={found} onPage={setPage} />
            </>
          ) : (
            <Text>{t("none")}</Text>
          )
        }
      </Loaded>
      {opened && <OpenPage page={opened} day={dayName(opened)} onClose={() => setOpened(null)} />}
    </>
  );
};
