import type { Preferences } from "@contract/api.ts";
import { AboutMe, LookAndLanguage, PersonBand, useChoice } from "@/features/my-account";
import { PasswordRow } from "@/features/new-password";
import { signOut, useMe } from "@/shared/auth";
import { defineTexts, useCommonTexts, useLanguage } from "@/shared/i18n";
import { dayOf, formatDay, usePrefersStill } from "@/shared/lib";
import { usePreferences } from "@/shared/preferences";
import { Button, Group, Groups, Page, Row, rowControl, Select, Switch } from "@/shared/ui";
import { ReminderGroup } from "./reminder-group";
import { YourData } from "./your-data";

const useTexts = defineTexts("profile", {
  en: {
    since: "Chatting with Mira since {{day}}",
    chats: "Your chats",
    chatsHelp: "How Mira talks to you, and what it notices.",
    style: "How Mira replies",
    listen: "Mostly listen",
    ideas: "Offer ideas too",
    length: "Length of replies",
    short: "Shorter",
    long: "Longer",
    guess: "Guess my mood from chats",
    guessNote: "Only you see your moods.",
    count: "Count me in the mood totals",
    countNote: "Admins see one number for everyone, with no names.",
    extras: "Little extras",
    extrasHelp: "For company and calm. Turn them off any time.",
    pip: "Pip, the mascot",
    effects: "Festive effects",
    effectsNote: "Shown for 20 days around each festival.",
    signingIn: "Signing in",
    signingInHelp: "Use at least 8 characters.",
    screen: "Privacy on a shared screen",
    screenHelp: "For when someone walks in.",
    exit: "Quick exit opens",
    exitNote: "The button is on every page.",
    weather: "A weather page",
    news: "A news page",
    search: "A search page",
  },
  ms: {
    since: "Bersembang dengan Mira sejak {{day}}",
    chats: "Sembang anda",
    chatsHelp: "Cara Mira bercakap dengan anda, dan apa yang diperhatikan.",
    style: "Cara Mira menjawab",
    listen: "Lebih banyak mendengar",
    ideas: "Beri idea juga",
    length: "Panjang jawapan",
    short: "Lebih pendek",
    long: "Lebih panjang",
    guess: "Teka perasaan saya daripada sembang",
    guessNote: "Hanya anda melihat perasaan anda.",
    count: "Kira saya dalam jumlah perasaan",
    countNote: "Pentadbir melihat satu jumlah untuk semua orang, tanpa nama.",
    extras: "Tambahan kecil",
    extrasHelp: "Untuk teman dan ketenangan. Boleh dimatikan bila-bila masa.",
    pip: "Pip, maskot Mira",
    effects: "Hiasan perayaan",
    effectsNote: "Ditunjukkan selama 20 hari sekitar setiap perayaan.",
    signingIn: "Log masuk",
    signingInHelp: "Gunakan sekurang-kurangnya 8 aksara.",
    screen: "Privasi pada skrin yang dikongsi",
    screenHelp: "Apabila seseorang masuk.",
    exit: "Keluar cepat membuka",
    exitNote: "Butang ini ada di setiap halaman.",
    weather: "Halaman cuaca",
    news: "Halaman berita",
    search: "Halaman carian",
  },
});

export const ProfilePage = () => {
  const t = useTexts();
  const common = useCommonTexts();
  const language = useLanguage();
  const { joinedAt } = useMe();
  const mine = usePreferences();
  const prefersStill = usePrefersStill();
  const choose = useChoice();
  const toggle = (name: keyof Preferences, isOn: boolean) => (
    <Switch checked={isOn} onChange={(event) => void choose({ [name]: event.target.checked })} />
  );
  return (
    <>
      <PersonBand
        about={t("since", {
          day: formatDay(dayOf(joinedAt), language, { day: "numeric", month: "long", year: "numeric" }),
        })}
      />
      <Page>
        <AboutMe>
          {(about) => (
            <Groups>
              {about}
              <LookAndLanguage />
              <Group isStacked title={t("chats")} help={t("chatsHelp")}>
                <Row title={t("style")}>
                  <Select
                    className={rowControl}
                    value={mine.replyStyle}
                    options={[
                      { value: "listen", label: t("listen") },
                      { value: "ideas", label: t("ideas") },
                    ]}
                    onChoose={(replyStyle) => void choose({ replyStyle })}
                  />
                </Row>
                <Row title={t("length")}>
                  <Select
                    className={rowControl}
                    value={mine.replyLength}
                    options={[
                      { value: "short", label: t("short") },
                      { value: "long", label: t("long") },
                    ]}
                    onChoose={(replyLength) => void choose({ replyLength })}
                  />
                </Row>
                <Row title={t("guess")} note={t("guessNote")}>
                  {toggle("guessMood", mine.guessMood)}
                </Row>
                <Row title={t("count")} note={t("countNote")}>
                  {toggle("countMe", mine.countMe)}
                </Row>
              </Group>
              <Group isStacked title={t("extras")} help={t("extrasHelp")}>
                <Row title={t("pip")}>{toggle("pip", mine.pip)}</Row>
                <Row title={t("effects")} note={t("effectsNote")}>
                  {toggle("effects", mine.effects ?? !prefersStill)}
                </Row>
              </Group>
              <ReminderGroup />
              <Group isStacked title={t("signingIn")} help={t("signingInHelp")}>
                <PasswordRow />
              </Group>
              <Group isStacked title={t("screen")} help={t("screenHelp")}>
                <Row title={t("exit")} note={t("exitNote")}>
                  <Select
                    className={rowControl}
                    value={mine.quickExit}
                    options={(["weather", "news", "search"] as const).map((value) => ({ value, label: t(value) }))}
                    onChoose={(quickExit) => void choose({ quickExit })}
                  />
                </Row>
              </Group>
              <YourData />
            </Groups>
          )}
        </AboutMe>
        <Button variant="quiet" onClick={() => void signOut()}>
          {common("signOut")}
        </Button>
      </Page>
    </>
  );
};
