// Also imported by the chat page, so keep it free of server code.
// A word list misses things. The model is asked to flag risk as well.
const CRISIS_PATTERNS: RegExp[] = [
  /\bsuicid/i,
  /\bkill(ing)?\s+my\s?self\b/i,
  /\bend(ing)?\s+(my\s+(own\s+)?life|it\s+all)\b/i,
  /\btak(e|ing)\s+my\s+(own\s+)?life\b/i,
  /\b(want|wanna|wish)\s+(to\s+)?(die|be\s+dead|disappear\s+forever)\b/i,
  /\b(don'?t|do\s+not|dont)\s+(want|wanna)\s+(to\s+)?(live|be\s+alive|wake\s+up)\b/i,
  /\bbetter\s+off\s+(dead|without\s+me)\b/i,
  /\bno\s+reason\s+to\s+(live|go\s+on)\b/i,
  /\b(self[\s-]?harm|cut(ting)?\s+my\s?self|hurt(ing)?\s+my\s?self)/i,
  // Malay
  /\bbunuh\s+diri\b/i,
  /\b(nak|mahu|ingin)\s+mati\b/i,
  /\btak\s+(nak|mahu|ingin)\s+hidup\b/i,
  /\bcederakan\s+diri\b/i,
];

export const isCrisis = (text: string): boolean => {
  const plain = text.replace(/[\u2018\u2019]/g, "'");
  return CRISIS_PATTERNS.some((pattern) => pattern.test(plain));
};

export const CRISIS_REPLY =
  `I'm really glad you told me. What you're feeling matters, and you deserve support from a person right now. I'm a chatbot, so I can't keep you safe on my own.

**If you are in immediate danger, call 999.**

In Malaysia you can also talk to someone here:

- **Befrienders Kuala Lumpur:** 03-7627 2929 (24 hours)
- **Talian HEAL:** 15555 (8am to midnight)

If you can, tell someone you trust what you've just told me, or stay near other people for now.

Are you safe at the moment?`;
