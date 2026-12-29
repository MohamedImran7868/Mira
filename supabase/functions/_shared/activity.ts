import type { Activity, ActivityKind, ActivityThing } from "./contract/api.ts";
import { type Database, rows } from "./database.ts";
import type { Caller } from "./serve.ts";

/** Adds a line to the activity log. The name is copied, so the line stays when the admin leaves. */
export const logActivity = async (
  db: Database,
  caller: Pick<Caller, "id" | "name">,
  { did, thing, name }: Pick<Activity, "did" | "thing" | "name">,
): Promise<void> => {
  await rows(
    db.from("activities").insert({
      user_id: caller.id,
      actor_name: caller.name,
      action_type: did,
      entity_type: thing,
      entity_name: name,
      message: `${caller.name} ${did} ${thing} ${name}`,
    }),
  );
};

type Row = {
  id: number;
  actor_name: string | null;
  action_type: string;
  entity_type: string;
  entity_name: string | null;
  created_at: string;
};
/** Lines from before the revamp use other words for the same things. */
const OLD_KIND: Record<string, ActivityKind> = {
  Added: "added",
  Updated: "changed",
  Deleted: "deleted",
  Submitted: "added",
};
const OLD_THING: Record<string, ActivityThing> = { student: "user" };

export const toActivity = (row: Row): Activity => ({
  id: row.id,
  who: row.actor_name ?? "",
  did: OLD_KIND[row.action_type] ?? (row.action_type as ActivityKind),
  thing: OLD_THING[row.entity_type] ?? (row.entity_type as ActivityThing),
  name: row.entity_name ?? "",
  at: row.created_at,
});
