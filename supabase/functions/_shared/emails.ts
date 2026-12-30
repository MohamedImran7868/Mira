// @ts-types="npm:@types/nodemailer@8.0.2"
import { createTransport } from "nodemailer";
import type { InBoth, Language } from "./contract/api.ts";
import { siteUrl } from "./serve.ts";

/** Mira's own mailbox. Until both are set nothing is sent, and the pages say so. */
const mailbox = () => ({ address: Deno.env.get("EMAIL_ADDRESS"), password: Deno.env.get("EMAIL_PASSWORD") });
export const emailWorks = (): boolean => Boolean(mailbox().address && mailbox().password);

/** Gmail, unless EMAIL_SERVER names another one. Supabase lets functions use port 465, but not 25 or 587. */
const connectToMail = () => {
  const [host, port = "465"] = (Deno.env.get("EMAIL_SERVER") || "smtp.gmail.com").split(":");
  const { address, password } = mailbox();
  return createTransport({
    host,
    port: Number(port),
    secure: port === "465",
    // Google shows the password in groups of four, and people copy the spaces too.
    auth: { user: address, pass: password?.replaceAll(" ", "") },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
};

/** Signs in to the mailbox without sending anything. */
export const canSignInToMail = (): Promise<boolean> => connectToMail().verify();

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, (character) => ESCAPES[character]);

type Email = { subject: InBoth; lines: InBoth; button?: { text: InBoth; path: string } };

/** One layout for every email. Both languages are in each one, the person's own language first. */
const layout = ({ lines, button }: Email, first: Language): string => {
  const part = (language: Language) =>
    `<p lang="${language}" style="margin:0 0 18px">${escapeHtml(lines[language])}</p>${
      button
        ? `<p style="margin:0 0 30px"><a href="${
          escapeHtml(siteUrl() + button.path)
        }" style="display:inline-block;background:#2F5486;color:#fff;border-radius:14px;padding:13px 22px;font-weight:600;text-decoration:none">${
          escapeHtml(button.text[language])
        }</a></p>`
        : ""
    }`;
  return `<!doctype html><html lang="${first}"><body style="margin:0;background:#F1F6FA;padding:32px 16px;font:17px/1.5 Figtree,Arial,sans-serif;color:#17263B"><div style="max-width:520px;margin:auto;background:#fff;border-radius:26px;padding:32px 34px 14px"><p style="font-size:24px;font-weight:700;color:#2F5486;margin:0 0 20px">Mira</p>${
    part(first)
  }<hr style="border:0;border-top:1px solid #D3DFEA;margin:0 0 24px">${
    part(first === "en" ? "ms" : "en")
  }</div></body></html>`;
};

/** The same words without the design. Mail with both is less likely to land in spam. */
const plainText = ({ lines, button }: Email, first: Language): string =>
  [first, first === "en" ? "ms" as const : "en" as const]
    .map((language) => [lines[language], button && siteUrl() + button.path].filter(Boolean).join("\n\n"))
    .join("\n\n---\n\n");

export const sendEmail = async (to: string, email: Email, language: Language): Promise<boolean> => {
  if (!emailWorks()) return false;
  try {
    await connectToMail().sendMail({
      from: { name: "Mira", address: mailbox().address ?? "" },
      to,
      subject: email.subject[language],
      html: layout(email, language),
      text: plainText(email, language),
    });
    return true;
  } catch (error) {
    // The code only, such as EAUTH for a wrong password. The message can hold the person's address.
    console.error("The email wasn't sent:", (error as { code?: string }).code ?? "unknown");
    return false;
  }
};

export const invitationEmail = (path: string): Email => ({
  subject: { en: "You're invited to help look after Mira", ms: "Anda dijemput membantu menjaga Mira" },
  lines: {
    en: "You're invited to be an admin of Mira. The button works once and stops after 24 hours.",
    ms: "Anda dijemput menjadi admin Mira. Butang ini boleh digunakan sekali sahaja dan tamat selepas 24 jam.",
  },
  button: { text: { en: "Set up my account", ms: "Sediakan akaun saya" }, path },
});

const REMINDERS = {
  mood: { path: "/", en: "You asked for a nudge at this time.", ms: "Anda minta diingatkan pada waktu ini." },
  journal: { path: "/journal", en: "You asked for a nudge at this time.", ms: "Anda minta diingatkan pada waktu ini." },
  breathe: { path: "/support", en: "You asked for a nudge at this time.", ms: "Anda minta diingatkan pada waktu ini." },
};
/** Says nothing about moods, chats or what it is for, because someone else may see the screen. */
export const reminderEmail = (purpose: keyof typeof REMINDERS): Email => ({
  subject: { en: "Your reminder", ms: "Peringatan anda" },
  lines: REMINDERS[purpose],
  button: { text: { en: "Open Mira", ms: "Buka Mira" }, path: REMINDERS[purpose].path },
});

export const unusedAccountEmail = (): Email => ({
  subject: { en: "Your Mira account will be deleted in 30 days", ms: "Akaun Mira anda akan dipadam dalam 30 hari" },
  lines: {
    en:
      "You haven't used your Mira account for two years. We'll delete it, with everything in it, in 30 days. Sign in once if you want to keep it.",
    ms:
      "Anda tidak menggunakan akaun Mira selama dua tahun. Kami akan memadamnya bersama semua isinya dalam 30 hari. Log masuk sekali jika anda mahu menyimpannya.",
  },
  button: { text: { en: "Sign in", ms: "Log masuk" }, path: "/login" },
});
