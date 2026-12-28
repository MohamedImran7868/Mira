import { defineTexts } from "@/shared/i18n";

export type PipKind = "signIn" | "register" | "reset" | "guest" | "newPassword" | "join" | "code";
export type Answer = {
  when: "came" | "typed" | "left";
  box: "first" | "password" | "other";
  type: string;
  value: string;
  isGood: boolean;
  isAllGood: boolean;
};
type Moment = Answer | { when: "hello" | "sent" };
type Line = { text: string; move?: "wave" | "hop" };

const useTexts = defineTexts("pip-says", {
  en: {
    "hello-signIn": "Hello! Who's there?",
    "hello-register": "Hi, I'm Pip. What's your name?",
    "hello-reset": "It happens to me too.",
    "hello-guest": "Come and sit with me.",
    "hello-newPassword": "Pick one only you know.",
    "hello-join": "Hi, I'm Pip. What's your name?",
    "hello-code": "Nearly there.",
    "ready-signIn": "The door's open. Come in!",
    "ready-register": "Look, your tree is in bloom!",
    "ready-reset": "Got it. Ready to send.",
    "ready-guest": "Come and sit with me.",
    "ready-newPassword": "All set.",
    "ready-join": "Look, your tree is in bloom!",
    "ready-code": "That was quick!",
    sent: "Off it goes!",
    sixNumbers: "Six numbers from your phone.",
    thanks: "Thank you!",
    typo: "Hmm, is there a typo?",
    andEmail: "And your email?",
    email: "What's your email?",
    lookAgain: "You can look at me again.",
    tooShort: "It needs 8 or more characters.",
    longer: "A bit longer. Still not looking.",
    notLooking: "Still not looking.",
    pickPassword: "Pick a password. I won't look.",
    yourPassword: "Your password? I won't look.",
    reach: "So the team can reach you.",
    niceToMeet: "Nice to meet you, {{name}}!",
    name: "What's your name?",
  },
  ms: {
    "hello-signIn": "Hai! Siapa di luar?",
    "hello-register": "Hai, saya Pip. Siapa nama anda?",
    "hello-reset": "Saya pun pernah lupa.",
    "hello-guest": "Mari duduk dengan saya.",
    "hello-newPassword": "Pilih yang anda seorang sahaja tahu.",
    "hello-join": "Hai, saya Pip. Siapa nama anda?",
    "hello-code": "Sikit sahaja lagi.",
    "ready-signIn": "Pintu sudah dibuka. Masuklah!",
    "ready-register": "Tengok, pokok anda berbunga!",
    "ready-reset": "Baik. Sedia untuk dihantar.",
    "ready-guest": "Mari duduk dengan saya.",
    "ready-newPassword": "Siap.",
    "ready-join": "Tengok, pokok anda berbunga!",
    "ready-code": "Cepatnya!",
    sent: "Dah terbang!",
    sixNumbers: "Enam nombor daripada telefon anda.",
    thanks: "Terima kasih!",
    typo: "Hmm, tersalah taip?",
    andEmail: "E-mel anda pula?",
    email: "Apa e-mel anda?",
    lookAgain: "Dah boleh pandang saya.",
    tooShort: "Perlu 8 aksara atau lebih.",
    longer: "Panjang sikit lagi. Saya tak tengok.",
    notLooking: "Saya masih tak tengok.",
    pickPassword: "Pilih kata laluan. Saya tak tengok.",
    yourPassword: "Kata laluan? Saya tak tengok.",
    reach: "Supaya pasukan boleh hubungi anda.",
    niceToMeet: "Selamat berkenalan, {{name}}!",
    name: "Siapa nama anda?",
  },
});

const PICKS_PASSWORD: PipKind[] = ["register", "join", "newPassword"];

/** What Pip says at each moment beside a form. Null means Pip says nothing new. */
export const usePipSays = (kind: PipKind) => {
  const t = useTexts();
  const picks = PICKS_PASSWORD.includes(kind);

  const aboutPassword = ({ when, value, isGood }: Answer): Line => {
    if (when === "left") return { text: t(isGood || !value ? "lookAgain" : "tooShort") };
    if (picks && value && !isGood) return { text: t("longer") };
    if (value) return { text: t("notLooking") };
    return { text: t(picks ? "pickPassword" : "yourPassword") };
  };
  const aboutEmail = ({ when, value, isGood }: Answer): Line => {
    if (isGood) return { text: t("thanks"), move: "wave" };
    if (when === "left" && value) return { text: t("typo") };
    return { text: t(kind === "register" ? "andEmail" : "email") };
  };

  return (moment: Moment): Line | null => {
    if (!("box" in moment)) {
      return moment.when === "hello" ? { text: t(`hello-${kind}`) } : { text: t("sent"), move: "wave" };
    }
    const { when, box, type, value, isAllGood } = moment;
    // While a password is still being typed, more may follow.
    if (isAllGood && (when === "left" || box !== "password")) return { text: t(`ready-${kind}`), move: "hop" };
    if (kind === "code") return { text: t("sixNumbers") };
    if (box === "password") return aboutPassword(moment);
    if (type === "email") return aboutEmail(moment);
    if (box === "other") return { text: t("reach") };
    if (value && when === "left") return { text: t("niceToMeet", { name: value.slice(0, 16) }), move: "wave" };
    return { text: t("name") };
  };
};
