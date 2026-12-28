import { beforeAll, describe, expect, it } from "vitest";
import type { ActionName, FunctionName, InputOf } from "../../supabase/functions/_shared/contract/api";
import { call, database, enterCode, newAdmin, newUser, type Person, refusalOf } from "./people";

type Role = "guest" | "user" | "adminNoCode" | "admin" | "superAdmin";
const people = {} as Record<Role, Person | undefined>;

beforeAll(async () => {
  people.guest = undefined;
  people.user = await newUser();
  people.adminNoCode = await newAdmin({ areas: ["users"] });
  people.admin = await enterCode(await newAdmin({ areas: ["users"] }));
  people.superAdmin = await enterCode(await newAdmin({ name: "imran", isSuper: true }));
});

/** One harmless action from every function, and what each kind of person gets. */
const SITE = ["ok", "ok", "ok", "ok", "ok"];
const SIGNED_IN = ["sign_in_needed", "ok", "ok", "ok", "ok"];
const USER_ONLY = ["sign_in_needed", "ok", "no_access", "no_access", "no_access"];
const ANY_ADMIN = ["sign_in_needed", "no_access", "code_needed", "ok", "ok"];
const OTHER_AREA = ["sign_in_needed", "no_access", "no_access", "no_access", "ok"];
const ROLES: Role[] = ["guest", "user", "adminNoCode", "admin", "superAdmin"];

const row = <F extends FunctionName, A extends ActionName<F>>(
  name: F,
  action: A,
  input: InputOf<F, A>,
  expected: string[],
) => ({ name, action, expected, run: (who: Person | undefined) => call(who, name, action, input) });

const ROWS = [
  row("site", "state", {}, SITE),
  row("site", "reads", { language: "ms" }, SITE),
  row("me", "get", {}, SIGNED_IN),
  row("chats", "list", {}, USER_ONLY),
  row("moods", "list", { from: "2026-12-01", to: "2026-12-28" }, USER_ONLY),
  row("journal", "list", { page: 1 }, USER_ONLY),
  row("keepsakes", "card", {}, USER_ONLY),
  row("feedback", "answers", {}, USER_ONLY),
  row("admin-dashboard", "numbers", { days: 7 }, ANY_ADMIN),
  row("admin-dashboard", "weekly", {}, ANY_ADMIN),
  row("admin-dashboard", "sheet", { days: 30, kind: "daily" }, OTHER_AREA.with(2, "code_needed")),
  row("admin-users", "list", { page: 1, search: "" }, ANY_ADMIN),
  row("admin-feedback", "list", { page: 1, search: "" }, OTHER_AREA),
  row("admin-resources", "list", { page: 1, search: "" }, OTHER_AREA),
  row("admin-health", "get", {}, OTHER_AREA),
  row("admin-team", "list", {}, OTHER_AREA),
  row("admin-settings", "get", {}, OTHER_AREA),
  row("admin-security", "list", { page: 1, search: "" }, OTHER_AREA),
];

describe("who may use what", () => {
  it.each(ROWS)("$name $action", async ({ run, expected }) => {
    const got = await Promise.all(
      ROLES.map((role) =>
        run(people[role]).then(
          () => "ok",
          (refusal: { code: string }) => refusal.code,
        ),
      ),
    );
    expect(got).toEqual(expected);
  });

  it("writes a line in the attack log when a user tries an admin page", async () => {
    const { data } = await database
      .from("security_events")
      .select("kind, outcome")
      .eq("account_email", people.user?.email ?? "")
      .eq("place", "admin-users");
    expect(data).toEqual([{ kind: "no_permission", outcome: "refused" }]);
  });

  it("refuses actions, fields and values it doesn't know", async () => {
    const send = (name: FunctionName, action: string, input: object) =>
      refusalOf(call(people.user, name, action as never, input as never));
    expect(await send("me", "becomeAdmin", {})).toBe("not_found");
    expect(await send("me", "savePreferences", { role: "admin" })).toBe("not_valid");
    expect(await send("me", "savePreferences", { look: "neon" })).toBe("not_valid");
    expect(await send("me", "save", { name: "x".repeat(61) })).toBe("too_long");
    expect(await send("me", "save", { name: "  " })).toBe("required");
  });

  it("slows down one connection that sends too much", async () => {
    const person = await newUser("busy");
    const answers = await Promise.all(
      Array.from({ length: 190 }, () =>
        call(person, "chats", "list", {}).then(
          () => "ok",
          (refusal) => refusal.code,
        ),
      ),
    );
    expect(answers.filter((answer) => answer === "too_many_tries").length).toBeGreaterThanOrEqual(10);
  });
});
