import { useCallback, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { Attack } from "@contract/api.ts";
import { serverQuery, useChange } from "@/shared/api";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { formatTime, formatWhen } from "@/shared/lib";
import {
  Button,
  ConfirmDialog,
  Failure,
  Loaded,
  Pagination,
  SearchBar,
  Section,
  Table,
  Text,
  toast,
} from "@/shared/ui";
import { useAttackTexts } from "./attacks";

const useTexts = defineTexts("attack-list", {
  en: {
    list: "Every attempt",
    searchLabel: "Search by connection or email",
    when: "When",
    what: "What",
    who: "Account",
    noAccount: "None",
    connection: "Connection",
    result: "Result",
    none: "No attempts in the last 30 days.",
    block: "Block",
    blockThis: "Block {{address}}",
    unblock: "Unblock",
    unblockThis: "Unblock {{address}}",
    title: "Block this connection?",
    text: "{{address}} won't be able to use Mira for 7 days. Other people on the same Wi-Fi are blocked too.",
    action: "Block for 7 days",
    blocked: "{{address}} is blocked for 7 days",
    unblocked: "{{address}} can use Mira again",
  },
  ms: {
    list: "Setiap percubaan",
    searchLabel: "Cari sambungan atau e-mel",
    when: "Bila",
    what: "Apa",
    who: "Akaun",
    noAccount: "Tiada",
    connection: "Sambungan",
    result: "Hasil",
    none: "Tiada percubaan dalam 30 hari lepas.",
    block: "Sekat",
    blockThis: "Sekat {{address}}",
    unblock: "Buka sekatan",
    unblockThis: "Buka sekatan {{address}}",
    title: "Sekat sambungan ini?",
    text: "{{address}} tidak akan dapat menggunakan Mira selama 7 hari. Orang lain di Wi-Fi yang sama turut disekat.",
    action: "Sekat selama 7 hari",
    blocked: "{{address}} disekat selama 7 hari",
    unblocked: "{{address}} boleh menggunakan Mira semula",
  },
});

export const AttackList = () => {
  const t = useTexts();
  const what = useAttackTexts();
  const language = useLanguage();
  const [shown, setShown] = useState({ search: "", page: 1 });
  const [blocking, setBlocking] = useState<string | null>(null);
  const onSearch = useCallback((search: string) => setShown({ search, page: 1 }), []);
  const query = useQuery({ ...serverQuery("admin-security", "list", shown), placeholderData: keepPreviousData });
  const block = useChange("admin-security", "block", {
    refresh: [["admin-security"]],
    onDone: (_, { address }) => {
      toast(t("blocked", { address }));
      setBlocking(null);
    },
  });
  const unblock = useChange("admin-security", "unblock", {
    refresh: [["admin-security"]],
    onDone: (_, { address }) => toast(t("unblocked", { address })),
  });

  const showWhat = ({ kind, hits }: Attack) => (
    <>
      <b>{what(kind)}</b>
      <br />
      <Text as="span" look="small">
        {`${what(`${kind}_what`)}, ${what("times", { count: hits })}`}
      </Text>
    </>
  );
  const showButton = ({ address, blocked }: Attack) =>
    blocked ? (
      <Button
        variant="plain"
        aria-label={t("unblockThis", { address })}
        isBusy={unblock.isPending && unblock.variables.address === address}
        onClick={() => unblock.mutate({ address })}
      >
        {t("unblock")}
      </Button>
    ) : (
      <Button variant="plain" aria-label={t("blockThis", { address })} onClick={() => setBlocking(address)}>
        {t("block")}
      </Button>
    );

  return (
    <Section title={t("list")}>
      <SearchBar label={t("searchLabel")} onSearch={onSearch} />
      <Failure error={unblock.error} />
      <Loaded query={query}>
        {(page) => (
          <>
            <Table
              label={t("list")}
              items={page.items}
              keyOf={({ id }) => id}
              empty={shown.search ? undefined : t("none")}
              columns={[
                { title: t("when"), show: ({ at }) => `${formatWhen(at, language)}, ${formatTime(at, language)}` },
                { title: t("what"), show: showWhat },
                { title: t("who"), show: ({ account }) => account ?? t("noAccount") },
                { title: t("connection"), show: ({ address }) => address },
                { title: t("result"), show: ({ outcome }) => what(outcome) },
                { title: "", show: showButton },
              ]}
            />
            <Pagination page={page} onPage={(next) => setShown({ ...shown, page: next })} />
          </>
        )}
      </Loaded>
      {blocking && (
        <ConfirmDialog
          title={t("title")}
          action={t("action")}
          isBusy={block.isPending}
          error={block.error}
          onConfirm={() => block.mutate({ address: blocking })}
          onClose={() => {
            block.reset();
            setBlocking(null);
          }}
        >
          <p>{t("text", { address: blocking })}</p>
        </ConfirmDialog>
      )}
    </Section>
  );
};
