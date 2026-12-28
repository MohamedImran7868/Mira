import { useCallback, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { FeedbackEntry, FeedbackStatus } from "@contract/api.ts";
import { StrongWords } from "@/features/console";
import { serverQuery, useChange } from "@/shared/api";
import { useErrorText } from "@/shared/errors";
import { defineTexts, useCommonTexts, useLanguage } from "@/shared/i18n";
import { formatWhen } from "@/shared/lib";
import {
  Button,
  ChipChoice,
  ConfirmDialog,
  Line,
  Loaded,
  Pagination,
  SearchBar,
  Section,
  Table,
  tagClass,
  type TagTone,
  Text,
  toast,
} from "@/shared/ui";
import styles from "./admin-feedback-page.module.css";
import { ReplyDialog } from "./reply-dialog";

const useTexts = defineTexts("feedback-list", {
  en: {
    list: "Everything people sent",
    searchLabel: "Search feedback",
    show: "Show",
    all: "All",
    new: "New",
    read: "Read",
    done: "Done",
    rating: "Rating",
    ratingOf: "{{rating}} of 5",
    comment: "Comment",
    noWords: "No words, only a rating",
    from: "From",
    sent: "Sent",
    status: "Status",
    changeStatus: "{{status}}. Change status",
    none: "No feedback yet.",
    reply: "Reply",
    replied: "Replied",
    replyTo: "Reply to {{from}}",
    repliedTo: "Replied to {{from}}",
    deleteFrom: "Delete the feedback of {{from}}",
    deleteTitle: "Delete this feedback?",
    deleteText: "Its rating leaves the charts too. This can't be undone.",
    deleted: "The feedback is deleted",
  },
  ms: {
    list: "Semua yang dihantar",
    searchLabel: "Cari maklum balas",
    show: "Tunjukkan",
    all: "Semua",
    new: "Baharu",
    read: "Dibaca",
    done: "Selesai",
    rating: "Penilaian",
    ratingOf: "{{rating}} daripada 5",
    comment: "Komen",
    noWords: "Tiada kata-kata, hanya penilaian",
    from: "Daripada",
    sent: "Dihantar",
    status: "Status",
    changeStatus: "{{status}}. Tukar status",
    none: "Belum ada maklum balas.",
    reply: "Balas",
    replied: "Dibalas",
    replyTo: "Balas kepada {{from}}",
    repliedTo: "Dibalas kepada {{from}}",
    deleteFrom: "Padam maklum balas {{from}}",
    deleteTitle: "Padam maklum balas ini?",
    deleteText: "Penilaiannya turut hilang daripada carta. Ini tidak boleh dibuat asal.",
    deleted: "Maklum balas telah dipadam",
  },
});

const AFTER: Record<FeedbackStatus, FeedbackStatus> = { new: "read", read: "done", done: "new" };
const TONE: Record<FeedbackStatus, TagTone> = { new: "main", read: "soft", done: "plain" };
const FILTERS = ["all", "new", "read", "done"] as const;

export const FeedbackList = () => {
  const t = useTexts();
  const common = useCommonTexts();
  const errorText = useErrorText();
  const language = useLanguage();
  const [shown, setShown] = useState({ search: "", page: 1 });
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [answering, setAnswering] = useState<FeedbackEntry | null>(null);
  const [deleting, setDeleting] = useState<FeedbackEntry | null>(null);
  const onSearch = useCallback((search: string) => setShown({ search, page: 1 }), []);
  const query = useQuery({
    ...serverQuery("admin-feedback", "list", { ...shown, ...(filter === "all" ? {} : { status: filter }) }),
    placeholderData: keepPreviousData,
  });
  const setStatus = useChange("admin-feedback", "setStatus", { refresh: [["admin-feedback", "list"]] });
  const remove = useChange("admin-feedback", "remove", {
    refresh: [["admin-feedback", "list"], ["admin-dashboard"]],
    onDone: () => {
      toast(t("deleted"));
      setDeleting(null);
    },
  });

  const moveOn = ({ id, status }: FeedbackEntry) =>
    setStatus.mutate(
      { id, status: AFTER[status], was: status },
      {
        onError: (error) => {
          toast(errorText(error.code));
          void query.refetch();
        },
      },
    );

  return (
    <Section title={t("list")}>
      <div className={styles.tools}>
        <SearchBar label={t("searchLabel")} onSearch={onSearch} />
        <ChipChoice
          label={t("show")}
          value={filter}
          options={FILTERS.map((value) => ({ value, label: t(value) }))}
          onChoose={(next) => {
            setFilter(next);
            setShown({ ...shown, page: 1 });
          }}
        />
      </div>
      <Loaded query={query}>
        {(page) => (
          <>
            <Table
              label={t("list")}
              items={page.items}
              keyOf={({ id }) => id}
              empty={shown.search || filter !== "all" ? undefined : t("none")}
              columns={[
                {
                  title: t("rating"),
                  show: ({ rating }) => <b className={styles.rating}>{t("ratingOf", { rating })}</b>,
                },
                {
                  title: t("comment"),
                  show: ({ text, strongWords }) =>
                    text ? (
                      <StrongWords isHidden={strongWords}>{text}</StrongWords>
                    ) : (
                      <Text as="span" look="muted">
                        {t("noWords")}
                      </Text>
                    ),
                },
                { title: t("from"), show: ({ from }) => from },
                { title: t("sent"), show: ({ sentAt }) => formatWhen(sentAt, language) },
                {
                  title: t("status"),
                  show: (entry) => (
                    <button
                      type="button"
                      className={tagClass(TONE[entry.status])}
                      aria-label={t("changeStatus", { status: t(entry.status) })}
                      disabled={setStatus.isPending}
                      onClick={() => moveOn(entry)}
                    >
                      {t(entry.status)}
                    </button>
                  ),
                },
                {
                  title: "",
                  show: (entry) => (
                    <Line>
                      <Button
                        variant="plain"
                        aria-label={t(entry.reply ? "repliedTo" : "replyTo", { from: entry.from })}
                        onClick={() => setAnswering(entry)}
                      >
                        {t(entry.reply ? "replied" : "reply")}
                      </Button>
                      <Button
                        variant="plain"
                        aria-label={t("deleteFrom", { from: entry.from })}
                        onClick={() => setDeleting(entry)}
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
      {answering && <ReplyDialog entry={answering} onClose={() => setAnswering(null)} />}
      {deleting && (
        <ConfirmDialog
          title={t("deleteTitle")}
          action={common("delete")}
          isBusy={remove.isPending}
          error={remove.error}
          onConfirm={() => remove.mutate({ id: deleting.id })}
          onClose={() => setDeleting(null)}
        >
          <p>{t("deleteText")}</p>
        </ConfirmDialog>
      )}
    </Section>
  );
};
