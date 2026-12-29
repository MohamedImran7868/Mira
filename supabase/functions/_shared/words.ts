/** Slurs can't be used as a name that others see. */
const SLURS =
  /\b(n[i1]gg(er|a)s?|f[a4]gg?[o0]ts?|k[i1]kes?|ch[i1]nks?|sp[i1]cs?|tr[a4]nn(y|ies)|ret[a4]rds?|keling|pariah)\b/i;

/** Strong words in feedback are sent as they are, but stay hidden from admins until they tap. */
const STRONG =
  /\b(f+u+c+k\w*|sh[i1]t\w*|b[i1]tch\w*|c+u+n+t+s?|ass?holes?|bastards?|d[i1]ckheads?|babi|sial(an)?|puki\w*|pantat|lancau|kimak|butoh|bodoh|celaka|haram\s?jadah)\b/i;

export const isRudeName = (name: string): boolean => SLURS.test(name);
export const hasStrongWords = (text: string): boolean => STRONG.test(text) || SLURS.test(text);
