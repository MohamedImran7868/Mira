import type { Attack, AttackKind } from "@contract/api.ts";
import { defineTexts } from "@/shared/i18n";

/** Names of what was tried and what Mira did about it. */
export const useAttackTexts = defineTexts("attacks", {
  en: {
    password_guessing: "Password guessing",
    password_guessing_what: "Many wrong passwords in a row",
    too_many_requests: "Too many requests",
    too_many_requests_what: "More in a minute than a person can send",
    robot: "Failed robot check",
    robot_what: "A form sent by a program",
    database_trick: "Database trick (SQL injection)",
    database_trick_what: "Database commands typed into a form",
    script: "Script in a form (XSS)",
    script_what: "Script code sent as text",
    no_permission: "Page without permission",
    no_permission_what: "An account asked for something it may not open",
    harmful_file: "Harmful file",
    harmful_file_what: "A file that wasn't really a picture",
    stopped: "Stopped",
    slowed: "Slowed down",
    refused: "Refused",
    blocked: "Blocked",
    shown_as_text: "Shown as plain text",
    times_one: "{{count}} time",
    times_other: "{{count}} times",
  },
  ms: {
    password_guessing: "Meneka kata laluan",
    password_guessing_what: "Banyak kata laluan salah berturut-turut",
    too_many_requests: "Terlalu banyak permintaan",
    too_many_requests_what: "Lebih banyak dalam seminit daripada yang mampu dihantar manusia",
    robot: "Gagal semakan robot",
    robot_what: "Borang yang dihantar oleh program",
    database_trick: "Helah pangkalan data (SQL injection)",
    database_trick_what: "Arahan pangkalan data ditaip dalam borang",
    script: "Skrip dalam borang (XSS)",
    script_what: "Kod skrip dihantar sebagai teks",
    no_permission: "Halaman tanpa kebenaran",
    no_permission_what: "Akaun meminta sesuatu yang tidak boleh dibukanya",
    harmful_file: "Fail berbahaya",
    harmful_file_what: "Fail yang sebenarnya bukan gambar",
    stopped: "Dihalang",
    slowed: "Diperlahankan",
    refused: "Ditolak",
    blocked: "Disekat",
    shown_as_text: "Dipaparkan sebagai teks biasa",
    times_other: "{{count}} kali",
  },
});

const SERIOUS: AttackKind[] = ["password_guessing", "no_permission"];

/** Someone is behind these more often than a stray program, so an admin should look. */
export const isWorthALook = ({ kind }: Attack): boolean => SERIOUS.includes(kind);
