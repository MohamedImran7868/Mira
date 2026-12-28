import { useState } from "react";
import type { Attack } from "@contract/api.ts";
import { Bars, ColourKey, Console, Halves, Note, Part } from "@/features/console";
import { useServer, useSiteState } from "@/shared/api";
import { defineTexts } from "@/shared/i18n";
import { useClock } from "@/shared/lib";
import { Button, Loaded, Page } from "@/shared/ui";
import styles from "./admin-security-page.module.css";
import { AttackList } from "./attack-list";
import { useAttackTexts } from "./attacks";
import { ProtectDialog } from "./protect-dialog";
import { Radar } from "./radar";

const useTexts = defineTexts("admin-security", {
  en: {
    title: "Security",
    about: "Only super admins see this page.",
    protect: "Under attack?",
    protected: "Protected mode is on",
    count_one: "{{count}} attempt stopped in the last 24 hours",
    count_other: "{{count}} attempts stopped in the last 24 hours",
    quiet: "Nobody has tried anything. The shield is up.",
    look: "Worth a look",
    handled: "Handled",
    private: "Chat messages are never checked or shown here.",
    shared:
      "A connection can be shared or hidden, so it shows where an attempt came from and doesn't prove who made it. Entries are deleted after 30 days.",
  },
  ms: {
    title: "Keselamatan",
    about: "Hanya pentadbir utama melihat halaman ini.",
    protect: "Sedang diserang?",
    protected: "Mod perlindungan dihidupkan",
    count_other: "{{count}} percubaan dihalang dalam 24 jam lepas",
    quiet: "Tiada sesiapa mencuba apa-apa. Perisai sentiasa ada.",
    look: "Patut dilihat",
    handled: "Sudah diuruskan",
    private: "Mesej sembang tidak pernah disemak atau ditunjukkan di sini.",
    shared:
      "Sambungan boleh dikongsi atau disembunyikan, jadi ia menunjukkan dari mana percubaan datang dan tidak membuktikan siapa yang melakukannya. Catatan dipadam selepas 30 hari.",
  },
});

const countKinds = (attacks: Attack[]): [Attack["kind"], number][] => {
  const counts = new Map<Attack["kind"], number>();
  for (const { kind } of attacks) counts.set(kind, (counts.get(kind) ?? 0) + 1);
  return [...counts].sort(([, one], [, other]) => other - one);
};

export const AdminSecurityPage = () => {
  const t = useTexts();
  const kindName = useAttackTexts();
  const now = useClock();
  const { protectedUntil } = useSiteState();
  const [isAsking, setIsAsking] = useState(false);
  const query = useServer("admin-security", "yesterday", {});
  const isProtected = protectedUntil !== null && Date.parse(protectedUntil) > now;
  return (
    <>
      <Console
        title={t("title")}
        about={t("about")}
        actions={<Button onClick={() => setIsAsking(true)}>{t(isProtected ? "protected" : "protect")}</Button>}
      >
        <Loaded query={query}>
          {(attacks) => (
            <Halves>
              <Part>
                <Radar attacks={attacks} />
              </Part>
              <Part title={attacks.length ? t("count", { count: attacks.length }) : t("quiet")}>
                <div className={styles.key}>
                  <ColourKey
                    items={[
                      { name: t("look"), colour: "var(--chart-guest)" },
                      { name: t("handled"), colour: "var(--chart-user)" },
                    ]}
                  />
                </div>
                <Bars
                  names="line"
                  bars={countKinds(attacks).map(([kind, value]) => ({ name: kindName(kind), value }))}
                />
                <Note>{t("private")}</Note>
              </Part>
            </Halves>
          )}
        </Loaded>
      </Console>
      <Page>
        <AttackList />
        <Note>{t("shared")}</Note>
      </Page>
      {isAsking && <ProtectDialog isOn={isProtected} onClose={() => setIsAsking(false)} />}
    </>
  );
};
