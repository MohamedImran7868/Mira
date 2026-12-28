import { useChange } from "@/shared/api";
import { defineTexts } from "@/shared/i18n";
import { ConfirmDialog, toast } from "@/shared/ui";

const useTexts = defineTexts("protect", {
  en: {
    title: "Is Mira under attack?",
    text: "Turn on protected mode for one hour. Guest chat pauses and sign-ups stop. People who already have an account can keep chatting, and Get help now keeps working.",
    turnOn: "Turn on for 1 hour",
    on: "Protected mode is on for 1 hour",
    titleOn: "Turn off protected mode?",
    textOn: "Guests can chat again and new people can sign up. It also turns off by itself within the hour.",
    turnOff: "Turn off now",
    off: "Protected mode is off",
  },
  ms: {
    title: "Adakah Mira sedang diserang?",
    text: "Hidupkan mod perlindungan selama satu jam. Sembang tetamu dijeda dan pendaftaran dihentikan. Orang yang sudah ada akaun boleh terus bersembang, dan Dapatkan bantuan tetap berfungsi.",
    turnOn: "Hidupkan selama 1 jam",
    on: "Mod perlindungan dihidupkan selama 1 jam",
    titleOn: "Matikan mod perlindungan?",
    textOn:
      "Tetamu boleh bersembang semula dan orang baharu boleh mendaftar. Mod ini juga mati sendiri dalam masa sejam.",
    turnOff: "Matikan sekarang",
    off: "Mod perlindungan dimatikan",
  },
});

export const ProtectDialog = ({ isOn, onClose }: { isOn: boolean; onClose: () => void }) => {
  const t = useTexts();
  const protect = useChange("admin-security", "protect", {
    refresh: [["site", "state"]],
    onDone: ({ protectedUntil }) => {
      toast(t(protectedUntil ? "on" : "off"));
      onClose();
    },
  });
  return (
    <ConfirmDialog
      title={t(isOn ? "titleOn" : "title")}
      action={t(isOn ? "turnOff" : "turnOn")}
      isBusy={protect.isPending}
      error={protect.error}
      onConfirm={() => protect.mutate({ on: !isOn })}
      onClose={onClose}
    >
      <p>{t(isOn ? "textOn" : "text")}</p>
    </ConfirmDialog>
  );
};
