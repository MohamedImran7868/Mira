import type { Me, Preferences } from "../_shared/contract/api.ts";
import { LEGAL_VERSION, LIMITS } from "../_shared/contract/limits.ts";
import {
  bool,
  language,
  list,
  MiraError,
  nullable,
  oneOf,
  optional,
  optionalText,
  text,
  whole,
} from "../_shared/check.ts";
import { logAttack } from "../_shared/attacks.ts";
import { type Database, maybe, randomCode, rows, scramble } from "../_shared/database.ts";
import { emailWorks } from "../_shared/emails.ts";
import { type Caller, done, limit, serveActions } from "../_shared/serve.ts";
import { checkPassword } from "../_shared/sign-up-checks.ts";
import { isRudeName } from "../_shared/words.ts";
import { readPreferences, toRow } from "../_shared/preferences.ts";
import { collectEverything } from "./everything.ts";

const PICTURES = "profile-picture";
const NO_PICTURE = "Default_pfp.jpg";

const pictureUrl = (fileName: string): string | null =>
  // Built by hand, because the server knows Supabase by an inside address when it runs on a computer.
  fileName === NO_PICTURE ? null : `/storage/v1/object/public/${PICTURES}/${fileName}`;

const codeState = async (db: Database, caller: Caller): Promise<Me["code"]> => {
  if (caller.role !== "admin") return null;
  if (caller.provedByCode) return "done";
  const { data, error } = await db.auth.admin.mfa.listFactors({ userId: caller.id });
  if (error) throw error;
  return data.factors.some((factor) => factor.status === "verified") ? "enter" : "set_up";
};

const hasAgreed = async (db: Database, caller: Caller): Promise<boolean> => {
  if (caller.role === "admin") return true;
  const { count, error } = await db.from("consents").select("id", { count: "exact", head: true })
    .eq("user_id", caller.id).eq("version", LEGAL_VERSION).eq("agreed", true).in("kind", ["terms", "privacy"]);
  if (error) throw error;
  return (count ?? 0) >= 2;
};

const dropOldPicture = async (db: Database, caller: Caller): Promise<void> => {
  const { user_image } = await rows(db.from("user").select("user_image").eq("userID", caller.id).single());
  if (user_image !== NO_PICTURE) await db.storage.from(PICTURES).remove([user_image]);
};

/** The first bytes say what a file really is, whatever its name says. */
const isWebp = (bytes: Uint8Array): boolean => {
  const letters = (from: number) => String.fromCharCode(...bytes.slice(from, from + 4));
  return letters(0) === "RIFF" && letters(8) === "WEBP";
};

/** An admin's password is worth more, so changing it needs the code too. */
const checkCode = (caller: Caller): void => {
  if (caller.role === "admin" && !caller.provedByCode) throw new MiraError("code_needed");
};

serveActions("me", "signed-in", (action) => {
  action("get", {}, async ({ db, caller }) => {
    const [profile, preferences, reminder, admin, code, agreed, newAnswers] = await Promise.all([
      rows(db.from("user").select("user_image, created_at").eq("userID", caller.id).single()),
      readPreferences(db, caller.id),
      maybe(db.from("reminders").select("is_on, at, days, purpose").eq("user_id", caller.id).maybeSingle()),
      maybe(db.from("admin").select("admin_contact").eq("userID", caller.id).maybeSingle()),
      codeState(db, caller),
      hasAgreed(db, caller),
      caller.studentId
        ? rows(
          db.from("feedback").select("feedback_id").eq("user_Id", caller.studentId)
            .not("reply", "is", null).is("reply_seen_at", null),
        )
        : [],
    ]);
    return {
      id: caller.id,
      name: caller.name,
      email: caller.email,
      picture: pictureUrl(profile.user_image),
      joinedAt: profile.created_at,
      role: caller.role,
      isSuperAdmin: caller.isSuperAdmin,
      areas: caller.areas,
      contact: admin?.admin_contact ?? "",
      code,
      preferences,
      reminder: reminder
        ? { isOn: reminder.is_on, at: reminder.at.slice(0, 5), days: reminder.days, purpose: reminder.purpose }
        : { isOn: false, at: "21:00", days: [1, 2, 3, 4, 5], purpose: "mood" as const },
      emailWorks: emailWorks(),
      needsConsent: !agreed,
      newAnswers: newAnswers.length,
    };
  });

  action(
    "save",
    { name: text(LIMITS.name), contact: optional(optionalText(LIMITS.contact)) },
    async ({ db, caller, input }) => {
      if (isRudeName(input.name)) throw new MiraError("rude_name", "name");
      await rows(
        db.from("user").update({ user_name: input.name, updated_at: new Date().toISOString() }).eq("userID", caller.id),
      );
      if (caller.role === "admin" && input.contact !== undefined) {
        await rows(db.from("admin").update({ admin_contact: input.contact }).eq("userID", caller.id));
      }
      return done;
    },
  );

  action("savePreferences", {
    look: optional(oneOf(["day", "night", "device"])),
    language: optional(language),
    pip: optional(bool),
    effects: optional(nullable(bool)),
    sceneMoving: optional(bool),
    replyStyle: optional(oneOf(["listen", "ideas"])),
    replyLength: optional(oneOf(["short", "long"])),
    guessMood: optional(bool),
    countMe: optional(bool),
    quickExit: optional(oneOf(["weather", "news", "search"])),
  }, async ({ db, caller, input }) => {
    const chosen: Partial<Preferences> = input;
    await rows(
      db.from("preferences").upsert({ user_id: caller.id, ...toRow(chosen), updated_at: new Date().toISOString() }),
    );
    // Mood guesses have their own consent, so turning them on or off is written down with its date.
    if (chosen.guessMood !== undefined) {
      await rows(
        db.from("consents").insert({
          user_id: caller.id,
          kind: "moods",
          version: LEGAL_VERSION,
          language: chosen.language ?? "en",
          agreed: chosen.guessMood,
        }),
      );
    }
    return done;
  });

  action("saveReminder", {
    isOn: bool,
    at: (value, field) => {
      const time = text(5)(value, field);
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new MiraError("not_valid", field);
      return time;
    },
    days: list(whole(1, 7), 7),
    purpose: oneOf(["mood", "journal", "breathe"]),
  }, async ({ db, caller, input }) => {
    await rows(
      db.from("reminders").upsert({
        user_id: caller.id,
        is_on: input.isOn,
        at: input.at,
        days: [...new Set(input.days)].sort(),
        purpose: input.purpose,
        updated_at: new Date().toISOString(),
      }),
    );
    return done;
  });

  action(
    "savePicture",
    { webp: text(Math.ceil(LIMITS.pictureBytes * 1.4)) },
    async ({ db, caller, input, address }) => {
      let bytes: Uint8Array;
      try {
        bytes = Uint8Array.from(atob(input.webp), (character) => character.charCodeAt(0));
      } catch {
        throw new MiraError("image_type");
      }
      if (bytes.length > LIMITS.pictureBytes) throw new MiraError("image_too_big");
      if (!isWebp(bytes)) {
        await logAttack(db, { kind: "harmful_file", outcome: "refused", address, place: "me", caller });
        throw new MiraError("image_type");
      }
      await dropOldPicture(db, caller);
      // The name is made here, so nobody can replace someone else's picture.
      const fileName = `${randomCode(16)}.webp`;
      const { error } = await db.storage.from(PICTURES).upload(fileName, bytes, { contentType: "image/webp" });
      if (error) throw error;
      await rows(db.from("user").update({ user_image: fileName }).eq("userID", caller.id));
      return { picture: pictureUrl(fileName) ?? "" };
    },
  );

  action("removePicture", {}, async ({ db, caller }) => {
    await dropOldPicture(db, caller);
    await rows(db.from("user").update({ user_image: NO_PICTURE }).eq("userID", caller.id));
    return done;
  });

  action("changePassword", { password: text(200, { keepSpaces: true }) }, async ({ db, caller, input }) => {
    checkCode(caller);
    await checkPassword(input.password);
    const { error } = await db.auth.admin.updateUserById(caller.id, { password: input.password });
    if (error) throw error;
    return done;
  });

  action("agree", { language, guessMood: bool }, async ({ db, caller, input }) => {
    const entry = (kind: string, agreed: boolean) => ({
      user_id: caller.id,
      kind,
      version: LEGAL_VERSION,
      language: input.language,
      agreed,
    });
    await rows(
      db.from("consents").insert([entry("terms", true), entry("privacy", true), entry("moods", input.guessMood)]),
    );
    await rows(db.from("preferences").upsert({ user_id: caller.id, guess_mood: input.guessMood }));
    return done;
  });

  action("makeBackupCodes", {}, async ({ db, caller }) => {
    checkCode(caller);
    if (caller.role !== "admin") throw new MiraError("no_access");
    const codes = Array.from({ length: 8 }, () => randomCode(5));
    await rows(db.from("backup_codes").delete().eq("user_id", caller.id));
    const hashes = await Promise.all(codes.map(scramble));
    await rows(db.from("backup_codes").insert(hashes.map((code_hash) => ({ user_id: caller.id, code_hash }))));
    return { codes: codes.map((code) => `${code.slice(0, 5)}-${code.slice(5)}`) };
  });

  // Made when asked and never kept.
  action("download", {}, async (context) => {
    await limit(context, "download", { seconds: 86_400, times: 3, code: "too_many_tries" });
    return { file: await collectEverything(context.db, context.caller) };
  });

  action("deleteAccount", {}, async ({ db, caller }) => {
    checkCode(caller);
    await dropOldPicture(db, caller);
    if (caller.role === "admin") {
      const { data, error } = await db.rpc("remove_admin", { p_user: caller.id });
      if (error) throw error;
      if (data === "last_super_admin") throw new MiraError("last_super_admin");
    } else {
      const { error } = await db.rpc("delete_auth_user", { user_id: caller.id });
      if (error) throw error;
    }
    return done;
  });
});
