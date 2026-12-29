import { expect, it } from "vitest";
import { isStrongPassword } from "@contract/limits.ts";
import { contactLink } from "@/pages/support/lib/contact-link";
import { findEmpty, looksLikeEmail } from "@/shared/api/use-form";
import { telLink, toCsv, whatsappLink } from "@/shared/lib";

it("asks for 8 to 72 characters in a password, and nothing more", () => {
  expect(["short77", "eight888", "a".repeat(72), "a".repeat(73)].map(isStrongPassword)).toEqual([
    false,
    true,
    true,
    false,
  ]);
});

it("names every box that is empty", () => {
  expect(findEmpty({ name: " ", email: "a@b.my" }, ["name", "email"])).toEqual({ name: "required" });
});

it("tells an email from a typo", () => {
  expect(["aina@example.com", " aina@example.com "].every(looksLikeEmail)).toBe(true);
  expect(["aina", "aina@example", "a b@example.com"].some(looksLikeEmail)).toBe(false);
});

it("turns what an admin typed into a safe link", () => {
  expect(contactLink("https://mentari.moh.gov.my")).toBe("https://mentari.moh.gov.my");
  expect(contactLink("mentari.moh.gov.my/klinik")).toBe("https://mentari.moh.gov.my/klinik");
  expect(contactLink("help@example.com")).toBe("mailto:help@example.com");
  expect(contactLink("03-7627 2929")).toBe("tel:0376272929");
  expect(contactLink("Counter 4, first floor")).toBeNull();
  expect(contactLink("javascript:alert(1)")).toBeNull();
});

it("makes numbers that a phone can use", () => {
  expect(telLink("+60 3-7627 2929")).toBe("tel:+60376272929");
  expect(whatsappLink("019-261 5999")).toBe("https://wa.me/60192615999");
});

it("writes a sheet that can't run a formula", () => {
  expect(
    toCsv([
      ["Name", "Note"],
      ["=1+1", 'She said "hi"'],
    ]),
  ).toContain(`"'=1+1","She said ""hi"""`);
});
