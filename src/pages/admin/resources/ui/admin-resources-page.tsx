import { type ReactNode, useState } from "react";
import { Bars, Console, Halves, Note, Part } from "@/features/console";
import { useServer } from "@/shared/api";
import { defineTexts } from "@/shared/i18n";
import { Button, Chip, ChipGroup, Loaded, Page } from "@/shared/ui";
import styles from "./admin-resources-page.module.css";
import { DeletedResources } from "./deleted-resources";
import { HelplineList } from "./helpline-list";
import { OpeningHours } from "./opening-hours";
import { ResourceDialog } from "./resource-dialog";
import { ResourceList } from "./resource-list";
import { Starters } from "./starters";

const useTexts = defineTexts("admin-resources", {
  en: {
    title: "Resources",
    about: "What people can read, and where they can call.",
    add: "Add a resource",
    hours: "Helplines open today",
    opened: "Opened this month",
    nothing: "Nobody has opened a resource yet.",
    times_one: "{{count}} time",
    times_other: "{{count}} times",
    counts: "Counts only. Who opened what isn't kept.",
    show: "Show",
    items: "Resources",
    helplines: "Helplines",
    due: "One needs a check",
    starters: "Chat starters",
    deleted: "Recently deleted",
  },
  ms: {
    title: "Sumber",
    about: "Apa yang boleh dibaca, dan di mana orang boleh menghubungi.",
    add: "Tambah bahan",
    hours: "Talian bantuan dibuka hari ini",
    opened: "Dibuka bulan ini",
    nothing: "Belum ada sesiapa membuka bahan.",
    times_other: "{{count}} kali",
    counts: "Kiraan sahaja. Siapa membuka apa tidak disimpan.",
    show: "Tunjukkan",
    items: "Bahan",
    helplines: "Talian bantuan",
    due: "Ada yang perlu disemak",
    starters: "Pembuka bicara",
    deleted: "Baru dipadam",
  },
});

const TABS = ["items", "helplines", "starters", "deleted"] as const;
type Tab = (typeof TABS)[number];

const PARTS: Record<Tab, () => ReactNode> = {
  items: ResourceList,
  helplines: HelplineList,
  starters: Starters,
  deleted: DeletedResources,
};

export const AdminResourcesPage = () => {
  const t = useTexts();
  const [tab, setTab] = useState<Tab>("items");
  const [isAdding, setIsAdding] = useState(false);
  const helplines = useServer("admin-resources", "helplines", {});
  const opens = useServer("admin-resources", "opens", {});
  const isDue = helplines.data?.some(({ checkDue }) => checkDue);
  const TabPart = PARTS[tab];
  return (
    <>
      <Console
        title={t("title")}
        about={t("about")}
        actions={<Button onClick={() => setIsAdding(true)}>{t("add")}</Button>}
      >
        <Halves>
          <Part title={t("hours")}>
            <Loaded query={helplines}>{(lines) => <OpeningHours helplines={lines} />}</Loaded>
          </Part>
          <Part title={t("opened")}>
            <Loaded query={opens}>
              {(items) =>
                items.length ? (
                  <Bars
                    names="line"
                    bars={items.map(({ title, opens: count }) => ({
                      name: title,
                      value: count,
                      tip: t("times", { count }),
                    }))}
                  />
                ) : (
                  <p>{t("nothing")}</p>
                )
              }
            </Loaded>
            <Note>{t("counts")}</Note>
          </Part>
        </Halves>
      </Console>
      <Page>
        <ChipGroup label={t("show")}>
          {TABS.map((each) => (
            <Chip key={each} isOn={each === tab} onClick={() => setTab(each)}>
              {t(each)}
              {each === "helplines" && isDue && <i className={styles.due} role="img" aria-label={t("due")} />}
            </Chip>
          ))}
        </ChipGroup>
        <div key={tab} className={styles.tab}>
          <TabPart />
        </div>
      </Page>
      {isAdding && <ResourceDialog onClose={() => setIsAdding(false)} />}
    </>
  );
};
