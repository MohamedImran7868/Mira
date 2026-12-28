import { type FormEvent, useState } from "react";
import type { Settings } from "@contract/api.ts";
import { Console } from "@/features/console";
import { LIMITS, useChange, useServer } from "@/shared/api";
import { defineTexts, useCommonTexts } from "@/shared/i18n";
import { cn } from "@/shared/lib";
import {
  Failure,
  FreeRow,
  Group,
  Loaded,
  Page,
  PlainRow,
  Row,
  SaveBar,
  Stepper,
  Switch,
  TextField,
  toast,
} from "@/shared/ui";
import styles from "./admin-settings-page.module.css";
import { ReplyShare } from "./reply-share";
import { useFestiveNote } from "./festive-note";

const useTexts = defineTexts("admin-settings", {
  en: {
    title: "Settings",
    about: "Only super admins see this page.",
    chat: "Chat",
    chatHelp: "Who can talk to Mira, and how much in a day.",
    guests: "Let guests chat",
    guestsNote: "One unsaved chat, without an account.",
    guestDaily: "Messages for a guest",
    userDaily: "Messages for a user",
    pause: "Pause Mira",
    pauseNote: "Stops new chats. Get help now keeps working.",
    festive: "Festive effects",
    festiveHelp: "They follow the Malaysian calendar by themselves, for about 20 days around each festival.",
    festiveOn: "Show them to everyone",
    notice: "Notice for everyone",
    noticeHelp: "A short line at the top of every page. Leave it empty to hide it.",
    nothing: "Nothing is showing",
    noticeHint: "People who read English see this one.",
    noticeHintMs: "People who read Bahasa Melayu see this one.",
    example: "Mira will be away on Sunday from 2am to 4am.",
    exampleMs: "Mira tidak tersedia pada hari Ahad dari 2 pagi hingga 4 pagi.",
  },
  ms: {
    title: "Tetapan",
    about: "Hanya pentadbir utama melihat halaman ini.",
    chat: "Sembang",
    chatHelp: "Siapa boleh berbual dengan Mira, dan berapa banyak sehari.",
    guests: "Benarkan tetamu bersembang",
    guestsNote: "Satu sembang yang tidak disimpan, tanpa akaun.",
    guestDaily: "Mesej untuk tetamu",
    userDaily: "Mesej untuk pengguna",
    pause: "Jeda Mira",
    pauseNote: "Menghentikan sembang baharu. Dapatkan bantuan tetap berfungsi.",
    festive: "Kesan perayaan",
    festiveHelp: "Mengikut kalendar Malaysia dengan sendirinya, kira-kira 20 hari di sekitar setiap perayaan.",
    festiveOn: "Tunjukkan kepada semua orang",
    notice: "Notis untuk semua",
    noticeHelp: "Satu ayat pendek di atas setiap halaman. Biarkan kosong untuk menyembunyikannya.",
    nothing: "Tiada apa-apa dipaparkan",
    noticeHint: "Orang yang membaca bahasa Inggeris melihat yang ini.",
    noticeHintMs: "Orang yang membaca Bahasa Melayu melihat yang ini.",
    example: "Mira will be away on Sunday from 2am to 4am.",
    exampleMs: "Mira tidak tersedia pada hari Ahad dari 2 pagi hingga 4 pagi.",
  },
});

const isSame = (one: Settings, other: Settings): boolean => JSON.stringify(one) === JSON.stringify(other);

/** Starts from what is saved. A new version of the saved settings starts it again. */
const SettingsForm = ({ saved }: { saved: Settings }) => {
  const t = useTexts();
  const common = useCommonTexts();
  const festiveNote = useFestiveNote();
  const [settings, setSettings] = useState(saved);
  const change = (part: Partial<Settings>) => setSettings((now) => ({ ...now, ...part }));
  const save = useChange("admin-settings", "save", {
    refresh: [["admin-settings"], ["site"], ["admin-dashboard"]],
    onDone: () => toast(common("saved")),
  });
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate(settings);
  };
  const notice = settings.notice.en || settings.notice.ms;
  return (
    <form onSubmit={onSubmit}>
      <Console title={t("title")} about={t("about")}>
        <ReplyShare settings={settings} onChange={(guestPool) => change({ guestPool })} />
      </Console>
      <Page>
        <div>
          <Group title={t("chat")} help={t("chatHelp")}>
            <Row title={t("guests")} note={t("guestsNote")}>
              <Switch checked={settings.guestsOn} onChange={(event) => change({ guestsOn: event.target.checked })} />
            </Row>
            <PlainRow title={t("guestDaily")}>
              <Stepper
                label={t("guestDaily")}
                value={settings.guestDaily}
                min={1}
                max={100}
                onChange={(guestDaily) => change({ guestDaily })}
              />
            </PlainRow>
            <PlainRow title={t("userDaily")}>
              <Stepper
                label={t("userDaily")}
                value={settings.userDaily}
                min={1}
                max={200}
                onChange={(userDaily) => change({ userDaily })}
              />
            </PlainRow>
            <Row title={t("pause")} note={t("pauseNote")}>
              <Switch checked={settings.paused} onChange={(event) => change({ paused: event.target.checked })} />
            </Row>
          </Group>
          <Group title={t("festive")} help={t("festiveHelp")}>
            <Row title={t("festiveOn")} note={festiveNote}>
              <Switch checked={settings.festiveOn} onChange={(event) => change({ festiveOn: event.target.checked })} />
            </Row>
          </Group>
          <Group title={t("notice")} help={t("noticeHelp")}>
            <FreeRow>
              <p className={cn(styles.preview, notice && styles.showing)}>{notice || t("nothing")}</p>
              <TextField
                label={common("english")}
                hint={t("noticeHint")}
                lang="en"
                maxLength={LIMITS.notice}
                placeholder={t("example")}
                value={settings.notice.en}
                onChange={(event) => change({ notice: { ...settings.notice, en: event.target.value } })}
              />
              <TextField
                label={common("malay")}
                hint={t("noticeHintMs")}
                lang="ms"
                maxLength={LIMITS.notice}
                placeholder={t("exampleMs")}
                value={settings.notice.ms}
                onChange={(event) => change({ notice: { ...settings.notice, ms: event.target.value } })}
              />
            </FreeRow>
          </Group>
          <Failure error={save.error} />
        </div>
        <SaveBar isShown={!isSame(settings, saved)} isSaving={save.isPending} onUndo={() => setSettings(saved)} />
      </Page>
    </form>
  );
};

export const AdminSettingsPage = () => {
  const t = useTexts();
  const query = useServer("admin-settings", "get", {});
  if (query.data) return <SettingsForm key={query.data.updatedAt} saved={query.data} />;
  return (
    <Console title={t("title")} about={t("about")}>
      <Loaded query={query}>{() => null}</Loaded>
    </Console>
  );
};
