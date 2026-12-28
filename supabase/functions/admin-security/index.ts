import type { Attack } from "../_shared/contract/api.ts";
import { logActivity } from "../_shared/activity.ts";
import { bool, MiraError, optionalText, pageNumber, text } from "../_shared/check.ts";
import { type Database, readPage, rows, searchable } from "../_shared/database.ts";
import { done, serveActions } from "../_shared/serve.ts";

const DAY = 86_400_000;
const address = text(64);

type Row = {
  id: number;
  kind: Attack["kind"];
  outcome: Attack["outcome"];
  account_email: string | null;
  address: string;
  hits: number;
  last_at: string;
};

const blockedNow = async (db: Database): Promise<Set<string>> => {
  const blocked = await rows(
    db.from("blocked_addresses").select("address").gt("blocked_until", new Date().toISOString()).limit(1_000),
  );
  return new Set(blocked.map((row) => row.address));
};

const toAttack = (row: Row, blocked: Set<string>): Attack => ({
  id: row.id,
  kind: row.kind,
  outcome: row.outcome,
  account: row.account_email,
  address: row.address,
  hits: row.hits,
  at: row.last_at,
  blocked: blocked.has(row.address),
});

serveActions("admin-security", "super-admin", (action) => {
  action("list", { page: pageNumber, search: optionalText(100) }, async ({ db, input }) => {
    const words = searchable(input.search);
    const blocked = await blockedNow(db);
    let query = db.from("security_events").select("*", { count: "exact" }).order("last_at", { ascending: false });
    if (words) query = query.or(`address.ilike.%${words}%,account_email.ilike.%${words}%`);
    return await readPage(query, input.page, (row: Row) => toAttack(row, blocked));
  });

  // The last 24 hours, for the picture at the top of the page.
  action("yesterday", {}, async ({ db }) => {
    const [found, blocked] = await Promise.all([
      rows(
        db.from("security_events").select("*").gt("last_at", new Date(Date.now() - DAY).toISOString())
          .order("last_at", { ascending: false }).limit(500),
      ),
      blockedNow(db),
    ]);
    return found.map((row: Row) => toAttack(row, blocked));
  });

  action("block", { address }, async (context) => {
    const { db, caller, input } = context;
    // Blocking the address they are using would lock them out.
    if (input.address === context.address) throw new MiraError("not_valid", "address");
    await rows(
      db.from("blocked_addresses").upsert({
        address: input.address,
        blocked_by: caller.name,
        blocked_until: new Date(Date.now() + 7 * DAY).toISOString(),
      }),
    );
    await logActivity(db, caller, { did: "blocked", thing: "address", name: input.address });
    return done;
  });

  action("unblock", { address }, async ({ db, caller, input }) => {
    await rows(db.from("blocked_addresses").delete().eq("address", input.address));
    await logActivity(db, caller, { did: "unblocked", thing: "address", name: input.address });
    return done;
  });

  // Turns guests and new sign-ups away for an hour. It ends by itself.
  action("protect", { on: bool }, async ({ db, caller, input }) => {
    const protectedUntil = input.on ? new Date(Date.now() + 3_600_000).toISOString() : null;
    await rows(db.from("settings").update({ protected_until: protectedUntil }).eq("only_row", true));
    if (input.on) await logActivity(db, caller, { did: "protected", thing: "site", name: "" });
    return { protectedUntil };
  });
});
