import { useState } from "react";
import { Link } from "react-router";
import { useChange } from "@/shared/api";
import { signOut } from "@/shared/auth";
import { PATHS } from "@/shared/config";
import { defineTexts, useCommonTexts } from "@/shared/i18n";
import { dayOf, saveFile } from "@/shared/lib";
import { Button, ConfirmDialog, Group, PlainRow, toast } from "@/shared/ui";

const useTexts = defineTexts("your-data", {
  en: {
    title: "Your data",
    help: "Deleting can't be undone.",
    everything: "Everything about me",
    everythingNote: "Chats, moods, journal and choices, in one file.",
    download: "Download",
    downloadTitle: "Download everything about me",
    downloadText: "One file with your account, chats, moods, journal, saved replies, support card and choices.",
    downloadCare: "Keep it somewhere private. Anyone who opens it can read it.",
    legal: "Privacy and terms",
    read: "Read",
    chats: "Chats",
    deleteAll: "Delete all",
    chatsTitle: "Delete all your chats?",
    chatsText: "Every chat goes for good. Your journal, moods and saved replies stay.",
    chatsGone: "Your chats are deleted",
    account: "Account",
    deleteAccount: "Delete account",
    accountTitle: "Delete your account?",
    accountText:
      "Your chats, moods, journal, saved replies and support card go with it. None of it can be brought back.",
    accountGone: "Your account is deleted. Take care.",
  },
  ms: {
    title: "Data anda",
    help: "Pemadaman tidak boleh dibatalkan.",
    everything: "Semua tentang saya",
    everythingNote: "Sembang, perasaan, jurnal dan pilihan, dalam satu fail.",
    download: "Muat turun",
    downloadTitle: "Muat turun semua tentang saya",
    downloadText: "Satu fail dengan akaun, sembang, perasaan, jurnal, jawapan disimpan, kad sokongan dan pilihan anda.",
    downloadCare: "Simpan di tempat yang peribadi. Sesiapa yang membukanya boleh membacanya.",
    legal: "Privasi dan terma",
    read: "Baca",
    chats: "Sembang",
    deleteAll: "Padam semua",
    chatsTitle: "Padam semua sembang anda?",
    chatsText: "Setiap sembang hilang selamanya. Jurnal, perasaan dan jawapan disimpan kekal.",
    chatsGone: "Sembang anda dipadam",
    account: "Akaun",
    deleteAccount: "Padam akaun",
    accountTitle: "Padam akaun anda?",
    accountText:
      "Sembang, perasaan, jurnal, jawapan disimpan dan kad sokongan anda akan hilang bersamanya. Semuanya tidak boleh dikembalikan.",
    accountGone: "Akaun anda dipadam. Jaga diri.",
  },
});

export const YourData = () => {
  const t = useTexts();
  const common = useCommonTexts();
  const [asking, setAsking] = useState<"download" | "chats" | "account" | null>(null);
  const close = () => setAsking(null);
  const download = useChange("me", "download", {
    onDone: ({ file }) => {
      saveFile(`mira-my-data-${dayOf()}.json`, JSON.stringify(file, null, 2), "application/json");
      close();
    },
  });
  const removeChats = useChange("chats", "removeAll", {
    refresh: [["chats"]],
    onDone: () => {
      close();
      toast(t("chatsGone"));
    },
  });
  const removeAccount = useChange("me", "deleteAccount", {
    onDone: () => {
      toast(t("accountGone"));
      void signOut();
    },
  });
  return (
    <Group isStacked title={t("title")} help={t("help")}>
      <PlainRow title={t("everything")} note={t("everythingNote")}>
        <Button variant="plain" onClick={() => setAsking("download")}>
          {t("download")}
        </Button>
      </PlainRow>
      <PlainRow title={t("legal")}>
        <Link viewTransition to={PATHS.legal}>
          {t("read")}
        </Link>
      </PlainRow>
      <PlainRow title={t("chats")}>
        <Button variant="danger" onClick={() => setAsking("chats")}>
          {t("deleteAll")}
        </Button>
      </PlainRow>
      <PlainRow title={t("account")}>
        <Button variant="danger" onClick={() => setAsking("account")}>
          {t("deleteAccount")}
        </Button>
      </PlainRow>
      {asking === "download" && (
        <ConfirmDialog
          title={t("downloadTitle")}
          action={t("download")}
          isBusy={download.isPending}
          error={download.error}
          onConfirm={() => download.mutate({})}
          onClose={close}
        >
          <p>{t("downloadText")}</p>
          <p>{t("downloadCare")}</p>
        </ConfirmDialog>
      )}
      {asking === "chats" && (
        <ConfirmDialog
          title={t("chatsTitle")}
          action={common("delete")}
          isBusy={removeChats.isPending}
          error={removeChats.error}
          onConfirm={() => removeChats.mutate({})}
          onClose={close}
        >
          <p>{t("chatsText")}</p>
        </ConfirmDialog>
      )}
      {asking === "account" && (
        <ConfirmDialog
          title={t("accountTitle")}
          action={t("deleteAccount")}
          isBusy={removeAccount.isPending}
          error={removeAccount.error}
          onConfirm={() => removeAccount.mutate({})}
          onClose={close}
        >
          <p>{t("accountText")}</p>
        </ConfirmDialog>
      )}
    </Group>
  );
};
