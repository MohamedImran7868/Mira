import { expect, it } from "vitest";
import { hasStrongWords, isRudeName } from "../../supabase/functions/_shared/words";

it("refuses slurs as names, and nothing else", () => {
  expect(isRudeName("Keling")).toBe(true);
  for (const name of ["Aina", "Dickson", "Scunthorpe", "Siti Bodoh"]) expect(isRudeName(name)).toBe(false);
});

it("marks strong words in feedback without touching ordinary ones", () => {
  for (const text of ["this is shit", "bodoh betul", "FUUUCK"]) expect(hasStrongWords(text)).toBe(true);
  for (const text of ["a class assignment", "Scunthorpe", "sialkot is a city"]) {
    expect(hasStrongWords(text)).toBe(false);
  }
});
