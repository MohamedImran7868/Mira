import type { Me } from "@contract/api.ts";
import { PATHS } from "@/shared/config";
import { defineTexts } from "@/shared/i18n";

export const useNavigationTexts = defineTexts("navigation", {
  en: {
    main: "Main",
    chat: "Chat",
    today: "Today",
    chats: "Chats",
    journal: "Journal",
    mood: "Mood",
    support: "Support",
    about: "About",
    aboutMira: "About Mira",
    legal: "Privacy and terms",
    dashboard: "Dashboard",
    users: "Users",
    feedback: "Feedback",
    resources: "Resources",
    health: "Health",
    admins: "Admins",
    security: "Security",
    settings: "Settings",
    account: "Your account",
    profile: "Profile",
    saved: "Saved replies",
    answers_one: "{{count}} answer",
    answers_other: "{{count}} answers",
    night: "Switch to night",
    day: "Switch to day",
    effects: "Festive effects",
    skip: "Skip to the page",
    notice: "Notice",
  },
  ms: {
    main: "Utama",
    chat: "Sembang",
    today: "Hari Ini",
    chats: "Sembang",
    journal: "Jurnal",
    mood: "Perasaan",
    support: "Sokongan",
    about: "Tentang",
    aboutMira: "Tentang Mira",
    legal: "Privasi dan terma",
    dashboard: "Papan pemuka",
    users: "Pengguna",
    feedback: "Maklum balas",
    resources: "Sumber",
    health: "Kesihatan sistem",
    admins: "Pentadbir",
    security: "Keselamatan",
    settings: "Tetapan",
    account: "Akaun anda",
    profile: "Profil",
    saved: "Jawapan disimpan",
    answers_other: "{{count}} jawapan",
    night: "Tukar ke malam",
    day: "Tukar ke siang",
    effects: "Kesan perayaan",
    skip: "Terus ke halaman",
    notice: "Notis",
  },
});

type Place = {
  key: "chat" | "today" | "chats" | "journal" | "mood" | "support" | "dashboard" | "users" | "feedback" | "resources" | "health" | "admins" | "security" | "settings"; // prettier-ignore
  path: string;
  /** For guests, some places explain what an account adds instead of opening. */
  asks?: "today" | "mood";
};

const GUEST: Place[] = [
  { key: "chat", path: PATHS.guestChat },
  { key: "today", path: PATHS.today, asks: "today" },
  { key: "mood", path: PATHS.mood, asks: "mood" },
  { key: "support", path: PATHS.support },
];
const USER: Place[] = [
  { key: "today", path: PATHS.today },
  { key: "chats", path: PATHS.chats },
  { key: "journal", path: PATHS.journal },
  { key: "mood", path: PATHS.mood },
  { key: "support", path: PATHS.support },
];

const adminPlaces = ({ areas, isSuperAdmin }: Me): Place[] => {
  const can = (area: Me["areas"][number]) => isSuperAdmin || areas.includes(area);
  return [
    { key: "dashboard", path: PATHS.admin },
    ...(can("users") ? [{ key: "users", path: PATHS.adminUsers } as const] : []),
    ...(can("feedback") ? [{ key: "feedback", path: PATHS.adminFeedback } as const] : []),
    ...(can("resources") ? [{ key: "resources", path: PATHS.adminResources } as const] : []),
    ...(can("health") ? [{ key: "health", path: PATHS.adminHealth } as const] : []),
    ...(isSuperAdmin
      ? ([
          { key: "admins", path: PATHS.adminTeam },
          { key: "security", path: PATHS.adminSecurity },
          { key: "settings", path: PATHS.adminSettings },
        ] as const)
      : []),
  ];
};

export const placesFor = (me: Me | null): Place[] => {
  if (!me) return GUEST;
  return me.role === "admin" ? adminPlaces(me) : USER;
};
