import type { Health, HealthPart, HealthStatus } from "../_shared/contract/api.ts";
import { rows } from "../_shared/database.ts";
import { serveActions } from "../_shared/serve.ts";

const PARTS: HealthPart[] = ["website", "sign_in", "database", "ai", "email"];
const HALF_HOUR = 30 * 60_000;
const SLOTS = 48;
const WORST: HealthStatus[] = ["not_set_up", "working", "slow", "down"];

type Row = { part: HealthPart; status: HealthStatus; took_ms: number | null; checked_at: string };

const worst = (found: HealthStatus[]): HealthStatus | null =>
  found.length ? WORST[Math.max(...found.map((status) => WORST.indexOf(status)))] : null;

/** Which half hour of the last day something happened in. The last one is now. */
const slotOf = (at: string): number => SLOTS - 1 - Math.floor((Date.now() - Date.parse(at)) / HALF_HOUR);

/** Checks of the same kind in a row become one problem with a length. */
const problemsOf = (checks: Row[]): Health["problems"] => {
  const problems: Health["problems"] = [];
  let before: Row | null = null;
  for (const check of checks) {
    const { part, status, checked_at } = check;
    if (status === "slow" || status === "down") {
      if (before?.part !== part || before.status !== status) {
        problems.push({ part, status, from: checked_at, minutes: 0 });
      }
      const problem = problems[problems.length - 1];
      problem.minutes = Math.round((Date.parse(checked_at) - Date.parse(problem.from)) / 60_000) + 5;
    }
    before = check;
  }
  return problems.sort((one, other) => other.from.localeCompare(one.from)).slice(0, 10);
};

serveActions("admin-health", "health", (action) => {
  action("get", {}, async ({ db }) => {
    const yesterday = new Date(Date.now() - SLOTS * HALF_HOUR).toISOString();
    // One request gives at most 1,000 rows. A day has 1,440 checks, so each part is asked for by itself.
    const [checksByPart, replies] = await Promise.all([
      Promise.all(PARTS.map((part) =>
        rows(
          db.from("health_checks").select("part, status, took_ms, checked_at").eq("part", part)
            .gte("checked_at", yesterday).order("checked_at"),
        )
      )),
      rows(
        db.from("reply_times").select("took_ms, created_at").gte("created_at", yesterday)
          .order("created_at", { ascending: false }),
      ),
    ]);
    const slots = Array.from({ length: SLOTS }, (_, slot) => slot);
    return {
      parts: PARTS.map((part, index) => {
        const checks = checksByPart[index] as Row[];
        const last = checks.at(-1);
        return {
          part,
          tookMs: last?.took_ms ?? null,
          now: last?.status ?? null,
          halfHours: slots.map((slot) =>
            worst(checks.filter((check) => slotOf(check.checked_at) === slot).map(({ status }) => status))
          ),
        };
      }),
      replySeconds: slots.map((slot) => {
        const times = replies.filter((row) => slotOf(row.created_at) === slot).map((row) => row.took_ms);
        return times.length ? Math.round(times.reduce((sum, took) => sum + took, 0) / times.length / 100) / 10 : null;
      }),
      problems: problemsOf(checksByPart.flat() as Row[]),
    };
  });
});
