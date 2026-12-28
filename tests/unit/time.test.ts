import { describe, expect, it, vi } from "vitest";
import { closingMinute, fromClock, toClock } from "@/pages/admin/resources/lib/clock-time";
import { dayOf, festivalOn, formatHours, formatWhen, isOpenNow, minuteOfDay, sayTime } from "@/shared/lib";

describe("days are counted in Malaysia", () => {
  it("starts a new day at midnight there", () => {
    expect(dayOf("2026-12-28T15:59:00Z")).toBe("2026-12-28");
    expect(dayOf("2026-12-28T16:00:00Z")).toBe("2026-12-29");
    expect(minuteOfDay(Date.parse("2026-12-28T16:05:00Z"))).toBe(5);
  });

  it("says when something was", () => {
    vi.useFakeTimers({ now: Date.parse("2026-12-28T17:00:00Z") });
    expect(formatWhen("2026-12-28T16:30:00Z", "en")).toBe("Today");
    expect(formatWhen("2026-12-28T15:30:00Z", "ms")).toBe("Semalam");
    expect(formatWhen("2026-12-25T04:00:00Z", "en")).toBe("Friday");
    expect(formatWhen("2026-12-01T04:00:00Z", "en")).toBe("1 Dec");
    expect(formatWhen("2025-12-01T04:00:00Z", "en")).toBe("1 Dec 2025");
  });
});

describe("helpline hours", () => {
  const day = { opensMinute: 480, closesMinute: 1_440 };

  it("are said the way people say them", () => {
    expect(formatHours(day, "en")).toBe("8am to midnight");
    expect(formatHours({ opensMinute: 0, closesMinute: 1_440 }, "ms")).toBe("24 jam");
    expect(sayTime(810, "en")).toBe("1:30pm");
    expect(sayTime(810, "ms")).toBe("1:30 tengah hari");
  });

  it("open and close on the minute", () => {
    expect([479, 480, 1_439].map((now) => isOpenNow(day, now))).toEqual([false, true, true]);
  });

  it("survive the time box in the admin form", () => {
    expect(toClock(480)).toBe("08:00");
    expect(fromClock("08:30")).toBe(510);
    expect(closingMinute(toClock(1_440))).toBe(1_440);
  });
});

it("shows a festival for twenty days, and never when switched off", () => {
  const site = { festiveOn: true, festivals: [{ kind: "christmas" as const, day: "2026-12-25" }] };
  expect(festivalOn("2026-12-14", site)).toBeNull();
  expect(festivalOn("2026-12-15", site)).toBe("christmas");
  expect(festivalOn("2027-01-03", site)).toBe("christmas");
  expect(festivalOn("2027-01-04", site)).toBeNull();
  expect(festivalOn("2026-12-25", { ...site, festiveOn: false })).toBeNull();
});
