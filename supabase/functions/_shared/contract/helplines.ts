import type { Helpline } from "./api.ts";

/** Shown when the database can't be reached, so help never depends on it. */
export const BUILT_IN_HELPLINES: Helpline[] = [
  {
    id: "befrienders",
    name: "Befrienders KL",
    about: { en: "Someone to listen, in confidence.", ms: "Ada orang yang sudi mendengar, secara sulit." },
    number: "03-7627 2929",
    whatsapp: "",
    opensMinute: 0,
    closesMinute: 1440,
  },
  {
    id: "kasih",
    name: "Talian Kasih",
    about: { en: "Family, safety and welfare worries.", ms: "Soal keluarga, keselamatan dan kebajikan." },
    number: "15999",
    whatsapp: "019-261 5999",
    opensMinute: 0,
    closesMinute: 1440,
  },
  {
    id: "heal",
    name: "Talian HEAL",
    about: {
      en: "Mental health support from the Ministry of Health.",
      ms: "Sokongan kesihatan mental daripada Kementerian Kesihatan.",
    },
    number: "15555",
    whatsapp: "",
    opensMinute: 480,
    closesMinute: 1440,
  },
];
