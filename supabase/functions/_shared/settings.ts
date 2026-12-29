import type { CheckedHelpline, FestivalKind, Helpline, Settings, Starter } from "./contract/api.ts";
import { BUILT_IN_HELPLINES } from "./contract/helplines.ts";
import { type Database, rows, today } from "./database.ts";

export type SiteSettings = Settings & { protectedUntil: string | null };

export const readSettings = async (db: Database): Promise<SiteSettings> => {
  const row = await rows(db.from("settings").select("*").single());
  const isProtected = row.protected_until && new Date(row.protected_until) > new Date();
  return {
    guestsOn: row.guests_on,
    guestDaily: row.guest_daily,
    userDaily: row.user_daily,
    guestPool: row.guest_pool,
    paused: row.paused,
    festiveOn: row.festive_on,
    notice: { en: row.notice_en, ms: row.notice_ms },
    updatedAt: row.updated_at,
    protectedUntil: isProtected ? row.protected_until : null,
  };
};

const THREE_MONTHS = 92 * 86_400_000;

export const readCheckedHelplines = async (db: Database): Promise<CheckedHelpline[]> => {
  const found = await rows(db.from("helplines").select("*").order("position"));
  return found.map((row) => ({
    id: row.id,
    name: row.name,
    about: { en: row.about_en, ms: row.about_ms },
    number: row.number,
    whatsapp: row.whatsapp,
    opensMinute: row.opens_minute,
    closesMinute: row.closes_minute,
    checkedOn: row.checked_on,
    checkedBy: row.checked_by,
    checkDue: Date.parse(today()) - Date.parse(row.checked_on) > THREE_MONTHS,
  }));
};

/** Never fails: help must show even when the database is down. */
export const readHelplines = async (db: Database): Promise<Helpline[]> => {
  try {
    const found = await readCheckedHelplines(db);
    if (!found.length) return BUILT_IN_HELPLINES;
    return found.map(({ checkedOn: _on, checkedBy: _by, checkDue: _due, ...line }) => line);
  } catch {
    return BUILT_IN_HELPLINES;
  }
};

export const readStarters = async (db: Database): Promise<Starter[]> => {
  const found = await rows(db.from("chat_starters").select("id, text_en, text_ms").order("created_at"));
  return found.map((row) => ({ id: row.id, text: { en: row.text_en, ms: row.text_ms } }));
};

export const readFestivals = async (db: Database): Promise<{ kind: FestivalKind; day: string }[]> => {
  const recent = new Date(Date.now() - 15 * 86_400_000).toISOString().slice(0, 10);
  return await rows(db.from("festive_days").select("kind, day").gte("day", recent).order("day").limit(6));
};
