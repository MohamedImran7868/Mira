import { useState } from "react";
import { useNavigate } from "react-router";
import type { Chat } from "@contract/api.ts";
import { callServer, findEmpty, LIMITS, useChange, useForm } from "@/shared/api";
import { chatPath, PATHS } from "@/shared/config";
import { defineTexts, useCommonTexts } from "@/shared/i18n";
import { Button, ConfirmDialog, Dialog, Failure, Fields, TextField, toast } from "@/shared/ui";
import { useChatCache } from "../model/chat-cache";

const useTexts = defineTexts("chat-options", {
  en: {
    rename: "Rename",
    renameTitle: "Rename this chat",
    name: "Name",
    remove: "Delete chat",
    removeTitle: "Delete this chat?",
    removeText: "{{name}}. It can't be brought back. Replies you saved stay in Saved replies.",
    removed: "Deleted",
  },
  ms: {
    rename: "Tukar nama",
    renameTitle: "Tukar nama sembang ini",
    name: "Nama",
    remove: "Padam sembang",
    removeTitle: "Padam sembang ini?",
    removeText: "{{name}}. Ia tidak boleh dikembalikan. Jawapan yang disimpan kekal di Jawapan disimpan.",
    removed: "Dipadam",
  },
});

const Rename = ({ chat, name, onClose }: { chat: Chat; name: string; onClose: () => void }) => {
  const t = useTexts();
  const common = useCommonTexts();
  const { refreshList } = useChatCache();
  const form = useForm(["name"], {
    check: (values) => findEmpty(values, ["name"]),
    send: async (values) => {
      await callServer("chats", "rename", { chatId: chat.id, name: values.name });
      await refreshList();
      onClose();
    },
  });
  return (
    <Dialog
      title={t("renameTitle")}
      onClose={onClose}
      actions={
        <Button type="submit" form="rename-chat" disabled={form.isSending}>
          {common("save")}
        </Button>
      }
    >
      <form id="rename-chat" onSubmit={form.onSubmit} noValidate>
        <Fields>
          <TextField
            label={t("name")}
            name="name"
            defaultValue={name}
            maxLength={LIMITS.chatName}
            error={form.errors.name}
          />
          <Failure error={form.failure} />
        </Fields>
      </form>
    </Dialog>
  );
};

export const ChatOptions = ({ chat, name }: { chat: Chat; name: string }) => {
  const t = useTexts();
  const common = useCommonTexts();
  const navigate = useNavigate();
  const [open, setOpen] = useState<"rename" | "remove" | null>(null);
  const { refreshList, forget } = useChatCache();
  const remove = useChange("chats", "remove", {
    onDone: async () => {
      await navigate(chatPath("new"), { replace: true });
      forget(chat.id);
      await refreshList();
      await navigate(PATHS.chats, { replace: true });
      toast(t("removed"));
    },
  });
  return (
    <>
      <Button variant="plain" onClick={() => setOpen("rename")}>
        {t("rename")}
      </Button>
      <Button variant="plain" onClick={() => setOpen("remove")}>
        {t("remove")}
      </Button>
      {open === "rename" && <Rename chat={chat} name={name} onClose={() => setOpen(null)} />}
      {open === "remove" && (
        <ConfirmDialog
          title={t("removeTitle")}
          action={common("delete")}
          isBusy={remove.isPending}
          error={remove.error}
          onConfirm={() => remove.mutate({ chatId: chat.id })}
          onClose={() => setOpen(null)}
        >
          <p>{t("removeText", { name })}</p>
        </ConfirmDialog>
      )}
    </>
  );
};
