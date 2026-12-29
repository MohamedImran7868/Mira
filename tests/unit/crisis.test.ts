import { describe, expect, it } from "vitest";
import { crisisReply, isCrisis, languageOf } from "../../supabase/functions/_shared/crisis";
import { BUILT_IN_HELPLINES } from "@contract/helplines.ts";

describe("finding danger in a message", () => {
  it.each([
    "I want to kill myself",
    "i dont want to live anymore",
    "I don’t want to wake up tomorrow",
    "everyone is better off without me",
    "there is no point in living",
    "I've been cutting myself again",
    "thinking about ending it all",
    "aku nak mati",
    "saya rasa nak bunuh diri",
    "tak sanggup hidup lagi",
    "penat nak hidup",
    "I watched Suicide Squad and now I want to die",
  ])("sees it in: %s", (message) => expect(isCrisis(message)).toBe(true));

  it.each([
    "life is hell",
    "he forced me to have sex",
    "they call me a slut",
    "my grandmother died last year",
    "Suicide Squad was a bad film",
    "nak mati ketawa tengok kucing tu",
    "I'm dying to see the results",
    "I killed it in my presentation",
    "tak nak makan",
  ])("lets Mira answer: %s", (message) => expect(isCrisis(message)).toBe(false));
});

describe("the reply when someone may be in danger", () => {
  it("answers in the language the person wrote in", () => {
    expect(languageOf("saya tak nak hidup lagi", "en")).toBe("ms");
    expect(languageOf("I don't want to be here", "ms")).toBe("en");
    expect(languageOf("kms", "ms")).toBe("ms");
  });

  it.each(["en", "ms"] as const)("names 999 and every helpline in %s", (language) => {
    const reply = crisisReply(language, BUILT_IN_HELPLINES);
    expect(reply).toContain("999");
    for (const { name, number } of BUILT_IN_HELPLINES) expect(reply).toContain(`**${name}:** ${number}`);
  });

  it("says when a line is open", () => {
    expect(crisisReply("en", BUILT_IN_HELPLINES)).toContain("15555 (8am to midnight)");
    expect(crisisReply("ms", BUILT_IN_HELPLINES)).toContain("15555 (8 pagi hingga tengah malam)");
  });
});
