import type { LibraryItem } from "../_shared/contract/api.ts";
import { logActivity } from "../_shared/activity.ts";
import {
  bool,
  id,
  inBoth,
  list,
  MiraError,
  object,
  oneOf,
  optional,
  optionalText,
  pageNumber,
  text,
  whole,
} from "../_shared/check.ts";
import { LIMITS } from "../_shared/contract/limits.ts";
import { readPage, rows, searchable, today } from "../_shared/database.ts";
import { done, serveActions } from "../_shared/serve.ts";
import { readCheckedHelplines } from "../_shared/settings.ts";

const KEPT_DAYS = 30;
const wording = object({
  title: optionalText(LIMITS.resourceTitle),
  body: optionalText(LIMITS.resourceBody),
  live: bool,
});

const titleOf = ({ en, ms }: Pick<LibraryItem, "en" | "ms">): string => en.title || ms.title;

serveActions("admin-resources", "resources", (action) => {
  action("list", { page: pageNumber, search: optionalText(100) }, ({ db, input }) => {
    const words = searchable(input.search);
    let query = db.from("library_items").select("*", { count: "exact" }).is("deleted_at", null)
      .order("created_at", { ascending: false });
    if (words) query = query.or(`title_en.ilike.%${words}%,title_ms.ilike.%${words}%`);
    return readPage(query, input.page, (row) => ({
      id: row.id,
      kind: row.kind,
      topics: row.topics,
      contact: row.contact,
      en: { title: row.title_en, body: row.body_en, live: row.live_en },
      ms: { title: row.title_ms, body: row.body_ms, live: row.live_ms },
      updatedAt: row.updated_at,
    }));
  });

  action("save", {
    id: optional(id),
    updatedAt: optional(text(40)),
    kind: oneOf(["article", "audio", "exercise", "guide", "helpline"]),
    topics: list(oneOf(["calm", "sleep", "family", "friend"]), 4),
    contact: optionalText(LIMITS.contact),
    en: wording,
    ms: wording,
  }, async ({ db, caller, input }) => {
    if (!titleOf(input)) throw new MiraError("required", "title");
    // A draft may be empty. Something everyone can read may not.
    for (const version of [input.en, input.ms]) {
      if (version.live && !version.title) throw new MiraError("required", "title");
      if (version.live && !version.body) throw new MiraError("required", "body");
    }
    const row = {
      kind: input.kind,
      topics: [...new Set(input.topics)],
      contact: input.contact,
      title_en: input.en.title,
      body_en: input.en.body,
      live_en: input.en.live,
      title_ms: input.ms.title,
      body_ms: input.ms.body,
      live_ms: input.ms.live,
      updated_at: new Date().toISOString(),
    };
    if (input.id) {
      const saved = await rows(
        db.from("library_items").update(row).eq("id", input.id).eq("updated_at", input.updatedAt ?? "").select("id"),
      );
      if (!saved.length) throw new MiraError("changed_meanwhile");
    } else {
      await rows(db.from("library_items").insert({ ...row, added_by: caller.name }));
    }
    await logActivity(db, caller, { did: input.id ? "changed" : "added", thing: "resource", name: titleOf(input) });
    return done;
  });

  action("remove", { id }, async ({ db, caller, input }) => {
    const removed = await rows(
      db.from("library_items").update({ deleted_at: new Date().toISOString(), deleted_by: caller.name })
        .eq("id", input.id).is("deleted_at", null).select("title_en, title_ms"),
    );
    if (!removed.length) throw new MiraError("not_found");
    await logActivity(db, caller, {
      did: "deleted",
      thing: "resource",
      name: removed[0].title_en || removed[0].title_ms,
    });
    return done;
  });

  action("deleted", {}, async ({ db }) => {
    const gone = await rows(
      db.from("library_items").select("id, kind, title_en, title_ms, deleted_at, deleted_by").not(
        "deleted_at",
        "is",
        null,
      )
        .order("deleted_at", { ascending: false }).limit(100),
    );
    return gone.map((row) => ({
      id: row.id,
      title: row.title_en || row.title_ms,
      kind: row.kind,
      deletedBy: row.deleted_by ?? "",
      daysLeft: Math.max(0, Math.ceil(KEPT_DAYS - (Date.now() - Date.parse(row.deleted_at)) / 86_400_000)),
    }));
  });

  action("restore", { id }, async ({ db, caller, input }) => {
    const back = await rows(
      db.from("library_items").update({ deleted_at: null, deleted_by: null }).eq("id", input.id)
        .not("deleted_at", "is", null).select("title_en, title_ms"),
    );
    if (!back.length) throw new MiraError("not_found");
    await logActivity(db, caller, {
      did: "brought_back",
      thing: "resource",
      name: back[0].title_en || back[0].title_ms,
    });
    return done;
  });

  action("opens", {}, async ({ db }) => {
    const from = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
    const opened = await rows(
      db.from("library_items").select("title_en, title_ms, library_opens(opens)").is("deleted_at", null)
        .gte("library_opens.day", from).limit(500),
    );
    return opened
      .map((row) => ({
        title: row.title_en || row.title_ms,
        opens: row.library_opens.reduce((sum, { opens }) => sum + opens, 0),
      }))
      .filter((row) => row.opens > 0)
      .sort((one, other) => other.opens - one.opens)
      .slice(0, 5);
  });

  // ---------- helplines ----------
  action("helplines", {}, ({ db }) => readCheckedHelplines(db));

  action("saveHelpline", {
    id: optional(id),
    name: text(LIMITS.name),
    about: inBoth(120),
    number: text(LIMITS.phone),
    whatsapp: optionalText(LIMITS.phone),
    opensMinute: whole(0, 1439),
    closesMinute: whole(1, 1440),
  }, async ({ db, caller, input }) => {
    if (input.closesMinute <= input.opensMinute) throw new MiraError("not_valid", "closesMinute");
    const row = {
      name: input.name,
      about_en: input.about.en,
      about_ms: input.about.ms,
      number: input.number,
      whatsapp: input.whatsapp,
      opens_minute: input.opensMinute,
      closes_minute: input.closesMinute,
      checked_on: today(),
      checked_by: caller.name,
    };
    if (input.id) {
      const saved = await rows(db.from("helplines").update(row).eq("id", input.id).select("id"));
      if (!saved.length) throw new MiraError("not_found");
    } else {
      await rows(db.from("helplines").insert({ ...row, position: 99 }));
    }
    await logActivity(db, caller, { did: input.id ? "changed" : "added", thing: "helpline", name: input.name });
    return done;
  });

  action("markChecked", { id }, async ({ db, caller, input }) => {
    const checked = await rows(
      db.from("helplines").update({ checked_on: today(), checked_by: caller.name }).eq("id", input.id).select("name"),
    );
    if (!checked.length) throw new MiraError("not_found");
    await logActivity(db, caller, { did: "checked", thing: "helpline", name: checked[0].name });
    return done;
  });

  // ---------- chat starters ----------
  action("addStarter", { text: inBoth(LIMITS.starter, 1) }, async ({ db, caller, input }) => {
    const { count, error } = await db.from("chat_starters").select("id", { count: "exact", head: true });
    if (error) throw error;
    if ((count ?? 0) >= LIMITS.starters) throw new MiraError("list_full");
    await rows(db.from("chat_starters").insert({ text_en: input.text.en, text_ms: input.text.ms }));
    await logActivity(db, caller, { did: "added", thing: "starter", name: input.text.en });
    return done;
  });

  action("removeStarter", { id }, async ({ db, caller, input }) => {
    const removed = await rows(db.from("chat_starters").delete().eq("id", input.id).select("text_en"));
    if (!removed.length) throw new MiraError("not_found");
    await logActivity(db, caller, { did: "deleted", thing: "starter", name: removed[0].text_en });
    return done;
  });
});
