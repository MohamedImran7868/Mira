import { expect, it } from "vitest";
import { growth, signed } from "@/pages/admin/dashboard/lib/compare";
import { areaPath, roundUp, splitAtGaps } from "@/features/console/lib/chart-paths";

it("never shows endless growth when it starts from nothing", () => {
  expect(growth(12, 0)).toBeNull();
  expect(growth(12, 8)).toBe(50);
  expect(signed(-3)).toBe("−3");
  expect(signed(0)).toBe("0");
});

it("leaves a gap in a line where a value is missing", () => {
  const [a, b, c] = [1, 2, 3].map((at) => ({ x: at, y: at }));
  expect(splitAtGaps([null, a, b, null, null, c])).toEqual([[a, b], [c]]);
  expect(splitAtGaps([null, null])).toEqual([]);
  expect(areaPath([a, b], 9)).toBe("M1.0 1.0L2.0 2.0V9.0H1.0z");
});

it("ends the side of a chart on a round number", () => {
  expect([0, 4, 5, 9, 11, 40, 41, 99, 101].map(roundUp)).toEqual([4, 4, 5, 10, 20, 40, 50, 100, 200]);
});
