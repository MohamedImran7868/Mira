import type { ErrorCode } from "./error-codes.ts";

/** What travels between the site and the server functions: one entry per function, one line per action. */
export type Language = "en" | "ms";
export type InBoth = Record<Language, string>;
export type Page<Item> = { items: Item[]; total: number; page: number; pageSize: number };

export type Mood = 1 | 2 | 3 | 4 | 5;
export type Look = "day" | "night" | "device";
export type Area = "users" | "feedback" | "resources" | "health";
export type ReportReason = "harmful" | "wrong" | "misunderstood" | "cold";
export type FestivalKind = "cny" | "fitri" | "adha" | "deepavali" | "christmas";

export type Preferences = {
  look: Look;
  language: Language;
  pip: boolean;
  /** Empty until the person chooses. */
  effects: boolean | null;
  sceneMoving: boolean;
  replyStyle: "listen" | "ideas";
  replyLength: "short" | "long";
  guessMood: boolean;
  countMe: boolean;
  quickExit: "weather" | "news" | "search";
};

export type Helpline = {
  id: string;
  name: string;
  about: InBoth;
  number: string;
  whatsapp: string;
  /** Minutes after midnight in Malaysia. 0 to 1440 is day and night. */
  opensMinute: number;
  closesMinute: number;
};
export type CheckedHelpline = Helpline & { checkedOn: string; checkedBy: string; checkDue: boolean };

export type Starter = { id: string; text: InBoth };

export type SiteState = {
  guestsOn: boolean;
  guestDaily: number;
  userDaily: number;
  paused: boolean;
  protectedUntil: string | null;
  notice: InBoth;
  festivals: { kind: FestivalKind; day: string }[];
  festiveOn: boolean;
  helplines: Helpline[];
  starters: Starter[];
};

export type ReadKind = "article" | "audio" | "exercise" | "guide" | "helpline";
export type ReadTopic = "calm" | "sleep" | "family" | "friend";
export type Read = { id: string; kind: ReadKind; topics: ReadTopic[]; title: string; body: string; contact: string };

export type Me = {
  id: string;
  name: string;
  email: string;
  picture: string | null;
  joinedAt: string;
  role: "user" | "admin";
  isSuperAdmin: boolean;
  areas: Area[];
  contact: string;
  /** An admin has to set up or enter the code from their phone. */
  code: "set_up" | "enter" | "done" | null;
  preferences: Preferences;
  reminder: Reminder;
  emailWorks: boolean;
  needsConsent: boolean;
  newAnswers: number;
};

export type Reminder = { isOn: boolean; at: string; days: number[]; purpose: "mood" | "journal" | "breathe" };

export type Chat = { id: string; name: string; lastMessageAt: string };
export type FoundChat = Chat & { found: string | null };
export type Message = {
  id: string;
  from: "me" | "mira";
  text: string;
  at: string;
  helpful: 1 | -1 | null;
  reported: boolean;
  savedId: string | null;
};
export type GuestLine = { from: "me" | "mira"; text: string; seal?: string };

/** The reply arrives as one of these per line. */
export type TalkEvent =
  | { type: "chat"; chat: Chat }
  | { type: "text"; text: string }
  | { type: "done"; messageId: string | null; crisis: boolean; left: number | null; seal?: string }
  | { type: "error"; code: ErrorCode };
export type TalkInput = {
  chatId?: string;
  clientId: string;
  message: string;
  language: Language;
  guest?: { history: GuestLine[]; robotToken?: string; agreed: boolean };
};

export type DayMood = { day: string; mood: Mood; source: "tap" | "guess" };
export type JournalPage = { id: string; day: string; mood: Mood | null; body: string };
export type SavedReply = { id: string; body: string; chatName: string; savedAt: string };
export type SupportCard = { helps: string[]; avoid: string[]; who: string; phone: string; note: string };

export type FeedbackTopic = "replies" | "speed" | "broken" | "idea";
export type FeedbackStatus = "new" | "read" | "done";
export type FeedbackAnswer = { id: string; mine: string; sentAt: string; from: string; text: string };
export type FeedbackEntry = {
  id: string;
  rating: number;
  text: string;
  from: string;
  topics: FeedbackTopic[];
  sentAt: string;
  status: FeedbackStatus;
  strongWords: boolean;
  reply: string | null;
};
export type ReplyReport = { id: string; reason: ReportReason; body: string; at: string };

export type DashboardNumbers = {
  users: number;
  newUsers: number;
  chats: number;
  chatsBefore: number;
  guestChats: number;
  guestChatsBefore: number;
  rating: number | null;
  ratingBefore: number | null;
  /** From five stars down to one. */
  stars: number[];
  days: { day: string; users: number; guests: number }[];
  /** Monday to Sunday, eight parts of three hours each. */
  hours: number[];
  usedToday: number;
  guestsUsedToday: number;
  guestPool: number;
  moods: number[] | null;
  latestFeedback: Pick<FeedbackEntry, "id" | "rating" | "text" | "strongWords">[];
  activity: Activity[];
  /** Only for super admins. Null means fewer than 10. */
  crisisReplies?: number | null;
};
export type WeeklyNumbers = {
  newUsers: number[];
  ratings: (number | null)[];
  helpful: (number | null)[];
  stars: number[];
  reasons: Record<ReportReason, number>;
  users: number;
  chattedThisWeek: number;
};
export type UserEntry = { id: string; name: string; email: string; joinedAt: string };

export type LibraryText = { title: string; body: string; live: boolean };
export type LibraryItem = {
  id: string;
  kind: ReadKind;
  topics: ReadTopic[];
  contact: string;
  en: LibraryText;
  ms: LibraryText;
  updatedAt: string;
};
export type DeletedItem = { id: string; title: string; kind: ReadKind; deletedBy: string; daysLeft: number };

export type ActivityKind =
  | "joined"
  | "invited"
  | "invite_cancelled"
  | "removed"
  | "made_super"
  | "undid_super"
  | "areas_changed"
  | "deleted"
  | "added"
  | "changed"
  | "brought_back"
  | "checked"
  | "blocked"
  | "unblocked"
  | "protected"
  | "downloaded";
export type ActivityThing =
  | "admin"
  | "user"
  | "resource"
  | "helpline"
  | "starter"
  | "feedback"
  | "settings"
  | "address"
  | "site"
  | "numbers";
export type Activity = { id: number; who: string; did: ActivityKind; thing: ActivityThing; name: string; at: string };
export type TeamMember = {
  id: string;
  name: string;
  email: string;
  contact: string;
  isSuperAdmin: boolean;
  areas: Area[];
  activeToday: boolean;
};
export type Invitation = {
  id: string;
  email: string;
  areas: Area[];
  status: "waiting" | "expired" | "cancelled" | "accepted";
  sentAt: string;
};

export type Settings = {
  guestsOn: boolean;
  guestDaily: number;
  userDaily: number;
  guestPool: number;
  paused: boolean;
  festiveOn: boolean;
  notice: InBoth;
  updatedAt: string;
};

export type HealthPart = "website" | "sign_in" | "database" | "ai" | "email";
export type HealthStatus = "working" | "slow" | "down" | "not_set_up";
export type Health = {
  parts: { part: HealthPart; tookMs: number | null; now: HealthStatus | null; halfHours: (HealthStatus | null)[] }[];
  /** Seconds until Mira answers, one for each half hour. */
  replySeconds: (number | null)[];
  problems: { part: HealthPart; status: HealthStatus; from: string; minutes: number }[];
};

export type AttackKind =
  | "password_guessing"
  | "too_many_requests"
  | "robot"
  | "database_trick"
  | "script"
  | "no_permission"
  | "harmful_file";
export type AttackOutcome = "stopped" | "slowed" | "refused" | "blocked" | "shown_as_text";
export type Attack = {
  id: number;
  kind: AttackKind;
  outcome: AttackOutcome;
  account: string | null;
  address: string;
  hits: number;
  at: string;
  blocked: boolean;
};

type Action<Input, Output> = { input: Input; output: Output };
type Nothing = Record<string, never>;
export type Done = { ok: true };

export type Api = {
  site: {
    state: Action<Nothing, SiteState>;
    reads: Action<{ language: Language }, Read[]>;
    opened: Action<{ id: string }, Done>;
  };
  account: {
    signIn: Action<
      { email: string; password: string; robotToken?: string },
      { accessToken: string; refreshToken: string }
    >;
    register: Action<
      {
        name: string;
        email: string;
        password: string;
        language: Language;
        agreed: boolean;
        guessMood: boolean;
        look: Look;
        pip: boolean;
        effects: boolean | null;
        sceneMoving: boolean;
        robotToken?: string;
      },
      Done
    >;
    resend: Action<{ email: string }, Done>;
    reset: Action<{ email: string; robotToken?: string }, Done>;
    invitation: Action<{ token: string }, { invitedBy: string }>;
    acceptInvitation: Action<
      { token: string; name: string; password: string; contact: string },
      { accessToken: string; refreshToken: string }
    >;
    useBackupCode: Action<{ code: string }, Done>;
  };
  me: {
    get: Action<Nothing, Me>;
    save: Action<{ name: string; contact?: string }, Done>;
    savePreferences: Action<Partial<Preferences>, Done>;
    saveReminder: Action<Reminder, Done>;
    savePicture: Action<{ webp: string }, { picture: string }>;
    removePicture: Action<Nothing, Done>;
    changePassword: Action<{ password: string }, Done>;
    agree: Action<{ language: Language; guessMood: boolean }, Done>;
    makeBackupCodes: Action<Nothing, { codes: string[] }>;
    download: Action<Nothing, { file: Record<string, unknown> }>;
    deleteAccount: Action<Nothing, Done>;
  };
  chats: {
    list: Action<Nothing, Chat[]>;
    read: Action<{ chatId: string }, Message[]>;
    rename: Action<{ chatId: string; name: string }, Done>;
    remove: Action<{ chatId: string }, Done>;
    removeAll: Action<Nothing, Done>;
    search: Action<{ words: string }, FoundChat[]>;
    mark: Action<{ messageId: string; helpful: 1 | -1 | null }, Done>;
    report: Action<{ messageId: string; reason: ReportReason }, Done>;
    bringGuestChat: Action<{ lines: GuestLine[] }, { chatId: string }>;
  };
  moods: {
    list: Action<{ from: string; to: string }, DayMood[]>;
    save: Action<{ day: string; mood: Mood }, Done>;
  };
  journal: {
    list: Action<{ page: number }, Page<JournalPage>>;
    save: Action<{ body: string; mood: Mood | null }, Done>;
    remove: Action<{ id: string }, Done>;
  };
  keepsakes: {
    saved: Action<Nothing, SavedReply[]>;
    save: Action<{ messageId: string }, { id: string }>;
    remove: Action<{ id: string }, Done>;
    card: Action<Nothing, SupportCard>;
    saveCard: Action<SupportCard, Done>;
  };
  feedback: {
    send: Action<{ rating: number; text: string; topics: FeedbackTopic[] }, Done>;
    answers: Action<Nothing, FeedbackAnswer[]>;
  };
  "admin-dashboard": {
    numbers: Action<{ days: 7 | 30 | 90 }, DashboardNumbers>;
    sheet: Action<{ days: 7 | 30 | 90; kind: "daily" | "feedback" }, { rows: (string | number)[][] }>;
    weekly: Action<Nothing, WeeklyNumbers>;
  };
  "admin-users": {
    list: Action<{ page: number; search: string }, Page<UserEntry>>;
    remove: Action<{ id: string }, Done>;
  };
  "admin-feedback": {
    list: Action<{ page: number; search: string; status?: FeedbackStatus }, Page<FeedbackEntry>>;
    setStatus: Action<{ id: string; status: FeedbackStatus; was: FeedbackStatus }, Done>;
    reply: Action<{ id: string; text: string }, Done>;
    remove: Action<{ id: string }, Done>;
    reports: Action<Nothing, ReplyReport[]>;
    review: Action<{ id: string }, Done>;
  };
  "admin-resources": {
    list: Action<{ page: number; search: string }, Page<LibraryItem>>;
    save: Action<Omit<LibraryItem, "id" | "updatedAt"> & { id?: string; updatedAt?: string }, Done>;
    remove: Action<{ id: string }, Done>;
    deleted: Action<Nothing, DeletedItem[]>;
    restore: Action<{ id: string }, Done>;
    opens: Action<Nothing, { title: string; opens: number }[]>;
    helplines: Action<Nothing, CheckedHelpline[]>;
    saveHelpline: Action<Omit<Helpline, "id"> & { id?: string }, Done>;
    markChecked: Action<{ id: string }, Done>;
    addStarter: Action<{ text: InBoth }, Done>;
    removeStarter: Action<{ id: string }, Done>;
  };
  "admin-team": {
    list: Action<Nothing, { members: TeamMember[]; invitations: Invitation[] }>;
    invite: Action<{ email: string; areas: Area[] }, { link: string; emailed: boolean }>;
    renewLink: Action<{ id: string }, { link: string; emailed: boolean }>;
    cancelInvite: Action<{ id: string }, Done>;
    saveAreas: Action<{ id: string; areas: Area[] }, Done>;
    setSuper: Action<{ id: string; isSuperAdmin: boolean }, Done>;
    remove: Action<{ id: string }, Done>;
    activity: Action<{ page: number; search: string }, Page<Activity>>;
  };
  "admin-settings": {
    get: Action<Nothing, Settings>;
    save: Action<Settings, Settings>;
  };
  "admin-health": { get: Action<Nothing, Health> };
  "admin-security": {
    list: Action<{ page: number; search: string }, Page<Attack>>;
    yesterday: Action<Nothing, Attack[]>;
    block: Action<{ address: string }, Done>;
    unblock: Action<{ address: string }, Done>;
    protect: Action<{ on: boolean }, { protectedUntil: string | null }>;
  };
};

export type FunctionName = keyof Api;
export type ActionName<F extends FunctionName> = keyof Api[F] & string;
export type InputOf<F extends FunctionName, A extends ActionName<F>> = Api[F][A] extends Action<infer I, unknown> ? I
  : never;
export type OutputOf<F extends FunctionName, A extends ActionName<F>> = Api[F][A] extends Action<infer _I, infer O> ? O
  : never;
