import { beforeAll, describe, expect, it } from "vitest";
import { findFestivals } from "../../supabase/functions/jobs/calendar";
import { call, database, enterCode, newAdmin } from "./people";

const run = (action: string, secret = "test-jobs-secret") =>
  fetch("http://127.0.0.1:54330/functions/v1/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-jobs-secret": secret },
    body: JSON.stringify({ action }),
  });

describe("the jobs", () => {
  beforeAll(async () => {
    await database.from("health_checks").delete().gt("id", 0);
  });

  it("only run with the secret", async () => {
    expect((await run("health", "wrong")).status).toBe(403);
    expect((await run("health", "")).status).toBe(403);
  });

  it.each(["reminders", "daily", "weekly", "monthly"])("%s finishes", async (action) => {
    expect((await run(action)).status).toBe(200);
  });

  it("writes down what works, for the health page", async () => {
    expect((await run("health")).status).toBe(200);
    const admin = await enterCode(await newAdmin({ areas: ["health"] }));
    const { parts, problems } = await call(admin, "admin-health", "get", {});
    expect(Object.fromEntries(parts.map(({ part, now }) => [part, now]))).toEqual(
      // Nothing serves the website itself in these tests.
      { website: "down", sign_in: "working", database: "working", ai: "working", email: "working" },
    );
    // The mailbox is left alone for half an hour, so Google doesn't lock it.
    await run("health");
    const { count } = await database
      .from("health_checks")
      .select("*", { count: "exact", head: true })
      .eq("part", "email");
    expect(count).toBe(1);
    expect(problems).toMatchObject([{ part: "website", status: "down" }]);
  });

  it("reads the festivals out of a calendar", () => {
    const event = (day: string, name: string) =>
      `BEGIN:VEVENT\r\nDTSTART;VALUE=DATE:${day}\r\nSUMMARY:${name}\r\nEND:VEVENT\r\n`;
    const calendar = [
      event("20260320", "Hari Raya Puasa"),
      event("20270206", "Chinese New Year's Day"),
      event("20270207", "Chinese New Year Holiday (regional holiday)"),
      event("20270207", "Second Day of Chinese New Year (regional holiday)"),
      event("20270205", "Chinese New Year's Eve"),
      event("20270310", "Hari Raya Puasa (tentative)"),
      event("20270311", "Hari Raya Puasa Holiday Day 2 (tentative)"),
      event("20270517", "Hari Raya Haji (tentative)"),
      event("20270518", "Hari Raya Haji (Day 2) (regional holiday) (tentative)"),
      event("20271028", "Diwali (regional holiday)"),
      event("20271224", "Christmas Eve"),
      event("20271225", "Christmas Day"),
      event("20270901", "Malaysia Day"),
    ].join("");
    expect(findFestivals(calendar, "2027-01-01")).toEqual([
      { kind: "cny", day: "2027-02-06" },
      { kind: "fitri", day: "2027-03-10" },
      { kind: "adha", day: "2027-05-17" },
      { kind: "deepavali", day: "2027-10-28" },
      { kind: "christmas", day: "2027-12-25" },
    ]);
  });
});
