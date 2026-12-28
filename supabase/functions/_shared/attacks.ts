import type { AttackKind, AttackOutcome } from "./contract/api.ts";
import type { Database } from "./database.ts";

type Entry = {
  kind: AttackKind;
  outcome: AttackOutcome;
  address: string;
  /** Which function it was. What was typed is never written down. */
  place: string;
  caller: { email: string } | null;
};

/** Adds a line to the attack log. A failure here must not stop the request. */
export const logAttack = async (db: Database, { kind, outcome, address, place, caller }: Entry): Promise<void> => {
  const { error } = await db.rpc("log_attack", {
    p_kind: kind,
    p_outcome: outcome,
    p_address: address,
    p_place: place,
    p_email: caller?.email ?? null,
  });
  if (error) console.error("The attack log failed:", error.code);
};

/** Private writing is never looked at, even when it holds code. */
const PRIVATE = ["chats", "journal", "keepsakes", "moods", "me"];
const DATABASE_TRICK =
  /('|")\s*(or|and)\s+('|")?\w+('|")?\s*=|\bunion\s+(all\s+)?select\b|;\s*(drop|delete|insert|update|alter)\s+\w+|\b(pg_sleep|xp_cmdshell)\b/i;
const SCRIPT = /<\s*script\b|\bon(error|load|click|mouseover)\s*=|javascript:/i;

/**
 * Notices code typed into a form. Nothing depends on this for safety: input never becomes part of a
 * database command, and the site shows it as plain text. It only fills the attack log.
 */
export const looksLikeAttack = (
  place: string,
  input: Record<string, unknown>,
): Pick<Entry, "kind" | "outcome"> | null => {
  if (PRIVATE.includes(place)) return null;
  const { password: _password, ...visible } = input;
  const typed = JSON.stringify(visible).replaceAll('\\"', '"');
  if (DATABASE_TRICK.test(typed)) return { kind: "database_trick", outcome: "stopped" };
  if (SCRIPT.test(typed)) return { kind: "script", outcome: "shown_as_text" };
  return null;
};
