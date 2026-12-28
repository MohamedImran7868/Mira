import type { Activity } from "@contract/api.ts";
import { defineTexts } from "@/shared/i18n";

const useTexts = defineTexts("activity", {
  en: {
    joined: "joined the team",
    invited: "invited {{thing}}",
    invite_cancelled: "cancelled the invitation of {{thing}}",
    removed: "removed {{thing}} from the team",
    made_super: "made {{thing}} a super admin",
    undid_super: "made {{thing}} a normal admin again",
    areas_changed: "changed what {{thing}} can open",
    deleted: "deleted {{thing}}",
    added: "added {{thing}}",
    changed: "changed {{thing}}",
    brought_back: "brought back {{thing}}",
    checked: "checked the number of {{thing}}",
    blocked: "blocked {{thing}}",
    unblocked: "unblocked {{thing}}",
    protected: "turned on protected mode",
    downloaded: "downloaded numbers",
    admin: "an admin",
    user: "a user",
    resource: "a resource",
    helpline: "a helpline",
    starter: "a chat starter",
    feedback: "a feedback",
    settings: "the settings",
    address: "a connection",
    site: "the site",
    numbers: "the numbers",
    someone: "Someone",
  },
  ms: {
    joined: "menyertai pasukan",
    invited: "menjemput {{thing}}",
    invite_cancelled: "membatalkan jemputan {{thing}}",
    removed: "mengeluarkan {{thing}} daripada pasukan",
    made_super: "menjadikan {{thing}} pentadbir utama",
    undid_super: "menjadikan {{thing}} pentadbir biasa semula",
    areas_changed: "mengubah apa yang boleh dibuka oleh {{thing}}",
    deleted: "memadam {{thing}}",
    added: "menambah {{thing}}",
    changed: "mengubah {{thing}}",
    brought_back: "mengembalikan {{thing}}",
    checked: "menyemak nombor {{thing}}",
    blocked: "menyekat {{thing}}",
    unblocked: "membuka sekatan {{thing}}",
    protected: "menghidupkan mod perlindungan",
    downloaded: "memuat turun angka",
    admin: "seorang pentadbir",
    user: "seorang pengguna",
    resource: "satu bahan",
    helpline: "satu talian bantuan",
    starter: "satu pembuka bicara",
    feedback: "satu maklum balas",
    settings: "tetapan",
    address: "satu sambungan",
    site: "laman ini",
    numbers: "angka",
    someone: "Seseorang",
  },
});

/** One line of the activity log, as a sentence. */
export const ActivityLine = ({ activity: { who, did, thing, name } }: { activity: Activity }) => {
  const t = useTexts();
  return (
    <span>
      <b>{who || t("someone")}</b> {t(did, { thing: name || t(thing) })}
    </span>
  );
};
