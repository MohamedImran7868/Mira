/** Lengths and amounts that the site and the server both keep to. */
export const LIMITS = {
  name: 60,
  email: 254,
  password: { min: 8, max: 72 },
  message: 2_000,
  chatName: 60,
  journalPage: 5_000,
  feedback: 500,
  feedbackReply: 500,
  cardLine: 60,
  cardLines: 5,
  cardNote: 160,
  phone: 30,
  contact: 200,
  resourceTitle: 80,
  resourceBody: 4_000,
  starter: 40,
  starters: 6,
  notice: 200,
  guestHistory: 12,
  freeRepliesPerDay: 600,
  pictureBytes: 1_000_000,
} as const;

/** The version of the privacy notice and terms that people agree to. Change it when the text changes. */
export const LEGAL_VERSION = "2026-12-28";

export const isStrongPassword = (password: string): boolean =>
  password.length >= LIMITS.password.min && password.length <= LIMITS.password.max;
