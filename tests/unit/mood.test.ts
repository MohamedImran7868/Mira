import { describe, expect, it } from "vitest";
import type { DayMood } from "@contract/api.ts";
import { daysOf, emptyBefore, moveMonth } from "@/pages/mood/model/month";
import { whatStandsOut } from "@/pages/mood/model/what-stands-out";

describe("a month", () => {
  it("moves over the new year", () => {
    expect(moveMonth("2026-12", 1)).toBe("2027-01");
    expect(moveMonth("2027-01", -1)).toBe("2026-12");
  });

  it("has the right days, in a week that starts on Monday", () => {
    expect(daysOf("2028-02")).toHaveLength(29);
    expect(daysOf("2026-12").at(-1)).toBe("2026-12-31");
    expect(emptyBefore("2026-12")).toBe(1); // 1 December 2026 is a Tuesday.
    expect(emptyBefore("2026-11")).toBe(6); // 1 November 2026 is a Sunday.
  });
});

describe("what stands out", () => {
  const days = (...list: [string, number][]) =>
    list.map(([day, mood]) => ({ day: `2026-12-${day}`, mood, source: "tap" }) as DayMood);

  it("says nothing before five noted days", () => {
    expect(whatStandsOut(days(["01", 5], ["02", 5]))).toEqual({ kind: "tooFew", noted: 2 });
  });

  it("names a weekday only when it's clearly harder", () => {
    // 7, 14 and 21 December are Mondays.
    const mostlyLight = days(["07", 4], ["14", 5], ["01", 1], ["02", 2], ["03", 1]);
    expect(whatStandsOut(mostlyLight)).toMatchObject({ isLight: true, days: 3, noted: 5, hardWeekday: 1 });
    const evenlyHard = days(["07", 4], ["08", 4], ["14", 4], ["15", 4], ["03", 1]);
    expect(whatStandsOut(evenlyHard)).toMatchObject({ isLight: false, days: 4, hardWeekday: null });
  });
});
