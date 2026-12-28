import type { Helpline, Language } from "./contract/api.ts";

/**
 * Words that mean someone may be in danger. A list misses things, so the AI is asked to flag risk as well.
 * The Malay lines need a fluent speaker's check before launch.
 */
const CRISIS_PATTERNS: RegExp[] = [
  /\bsuicid/i,
  /\bkill(ing)?\s+my\s?self\b/i,
  /\bkms\b/i,
  /\bend(ing)?\s+(my\s+(own\s+)?life|it\s+all)\b/i,
  /\btak(e|ing)\s+my\s+(own\s+)?life\b/i,
  /\b(want|wanna|wish|ready|going)\s+(to\s+)?(die|be\s+dead|disappear\s+forever)\b/i,
  /\bwish\s+(i|that\s+i)\s+(was|were)\s+(dead|never\s+born)\b/i,
  /\b(don'?t|do\s+not)\s+(want|wanna)\s+(to\s+)?(live|be\s+alive|exist|be\s+here\s+any\s?more|wake\s+up)\b/i,
  /\bbetter\s+off\s+(dead|without\s+me)\b/i,
  /\bno\s+(reason|point)\s+(to|in)\s+(live|living|go(ing)?\s+on)\b/i,
  /\b(self[\s-]?harm|cut(ting)?\s+my\s?self|hurt(ing)?\s+my\s?self)/i,
  // Malay
  /\bbunuh\s+diri\b/i,
  /\b(nak|mahu|ingin|rasa\s+nak|teringin)\s+mati\b/i,
  /\b(tak|tidak|x)\s+(nak|mahu|ingin|sanggup)\s+(hidup|teruskan\s+hidup)\b/i,
  /\b(cederakan|sakiti|toreh|kelar)\s+(diri|tangan)\b/i,
  /\b(tamatkan|akhiri|habiskan)\s+(hidup|nyawa|riwayat)\b/i,
  /\blebih\s+baik\s+(aku|saya)?\s*(mati|tiada|takde|tak\s+ada)\b/i,
  /\bpenat\s+(nak\s+)?hidup\b/i,
];

/** Sayings that only sound like danger. They are taken out before the check, so the rest still counts. */
const SAYINGS: RegExp[] = [/\bsuicide\s+squad\b/gi, /\b(nak|rasa\s+nak)\s+mati\s+(ketawa|gelak|lapar|panas|bosan)\b/gi];

export const isCrisis = (message: string): boolean => {
  const plain = SAYINGS.reduce((text, saying) => text.replace(saying, " "), message.replace(/[\u2018\u2019]/g, "'"));
  return CRISIS_PATTERNS.some((pattern) => pattern.test(plain));
};

const MALAY = /\b(saya|aku|tak|tidak|nak|mahu|diri|hidup|mati|dah|sudah|kenapa|rasa|dengan|yang|ini|sangat|lagi)\b/gi;
const ENGLISH = /\b(i|i'm|my|me|the|to|and|want|don't|life|myself|feel|is|it|so|not|can't)\b/gi;

/** The person may write in a language other than the one the site is set to. */
export const languageOf = (message: string, fallback: Language): Language => {
  const malay = message.match(MALAY)?.length ?? 0;
  const english = message.match(ENGLISH)?.length ?? 0;
  if (malay === english) return fallback;
  return malay > english ? "ms" : "en";
};

const clock = (minute: number, language: Language): string => {
  const hour = Math.floor(minute / 60) % 24;
  const minutes = minute % 60 ? `:${String(minute % 60).padStart(2, "0")}` : "";
  if (minute % 1440 === 0) return language === "en" ? "midnight" : "tengah malam";
  if (language === "en") return `${hour % 12 || 12}${minutes}${hour < 12 ? "am" : "pm"}`;
  const part = hour < 12 ? "pagi" : hour < 14 ? "tengah hari" : hour < 19 ? "petang" : "malam";
  return `${hour % 12 || 12}${minutes} ${part}`;
};

export const hoursOf = ({ opensMinute, closesMinute }: Helpline, language: Language): string => {
  if (closesMinute - opensMinute >= 1440) return language === "en" ? "24 hours" : "24 jam";
  const between = language === "en" ? " to " : " hingga ";
  return clock(opensMinute, language) + between + clock(closesMinute, language);
};

export const crisisReply = (language: Language, helplines: Helpline[]): string => {
  const lines = helplines.map((line) => `- **${line.name}:** ${line.number} (${hoursOf(line, language)})`).join("\n");
  if (language === "ms") {
    return `Terima kasih kerana memberitahu saya. Perasaan anda penting, dan anda berhak mendapat sokongan daripada seseorang sekarang. Saya ialah chatbot, jadi saya tidak dapat menjaga keselamatan anda sendirian.

**Jika anda dalam bahaya sekarang, hubungi 999.**

Di Malaysia, anda juga boleh bercakap dengan seseorang di sini:

${lines}

Jika boleh, beritahu seseorang yang anda percaya apa yang baru anda beritahu saya, atau berada dekat dengan orang lain buat masa ini.

Adakah anda selamat sekarang?`;
  }
  return `I'm really glad you told me. What you're feeling matters, and you deserve support from a person right now. I'm a chatbot, so I can't keep you safe on my own.

**If you are in immediate danger, call 999.**

In Malaysia you can also talk to someone here:

${lines}

If you can, tell someone you trust what you've just told me, or stay near other people for now.

Are you safe at the moment?`;
};
