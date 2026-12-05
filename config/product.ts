/**
 * Business rules for Datcha. Components and server code read these values;
 * nothing here should be hardcoded anywhere else. The Postgres rate limits in
 * Phase 3 mirror `limits` and must be kept in sync (see DECISIONS.md).
 */
export const product = {
  name: "Datcha",
  minAge: 18,

  edition: {
    /** Profiles per daily edition */
    size: 8,
    /** New edition drops at this local time in `timeZone` (24h, HH:mm) */
    dropTime: "19:00",
    timeZone: "Asia/Kolkata",
  },

  postcard: {
    /** Max characters in a postcard-like note */
    noteMaxLength: 140,
  },

  undo: {
    /** Free "undo last pass" uses per day */
    freePassUndosPerDay: 1,
  },

  limits: {
    swipesPerDay: 200,
    messagesPerMinute: 60,
    reportsPerDay: 10,
  },

  profile: {
    photos: {
      min: 3,
      max: 6,
      maxBytes: 4 * 1024 * 1024,
      mimeTypes: ["image/jpeg", "image/png", "image/webp"],
    },
    interests: { min: 3, max: 10 },
    prompts: { count: 3 },
    bioMaxLength: 300,
    promptAnswerMaxLength: 200,
  },

  chat: {
    /** Suggested reply chips shown on a new match */
    replyChipCount: 3,
    /** Mirrors the messages_body_length CHECK in Postgres */
    messageMaxLength: 2000,
    /** Messages loaded per page in a thread */
    pageSize: 50,
    /** Quick reactions offered on a message */
    reactions: ["❤️", "😂", "😮", "👍", "🔥", "🥲"],
    /** Typing indicator: send at most this often, hide after this long without a signal */
    typingThrottleMs: 2500,
    typingTimeoutMs: 4000,
    /** Signed chat image URLs live this long */
    mediaUrlTtlSeconds: 60 * 60,
  },

  legal: {
    /**
     * Public address for privacy questions, shown on /privacy. null until there is one: the page
     * then points people to Settings and in-app reporting.
     */
    privacyContactEmail: null as string | null,
  },
} as const;

/** Fixed list of supported cities. Labels live in messages/en.json under `cities`. */
export const CITIES = [
  "mumbai",
  "delhi",
  "bengaluru",
  "hyderabad",
  "chennai",
  "kolkata",
  "pune",
  "ahmedabad",
  "jaipur",
  "chandigarh",
  "gurugram",
  "noida",
  "goa",
  "kochi",
  "indore",
  "lucknow",
] as const;
export type City = (typeof CITIES)[number];

/** Dating intentions. Mirrors the `intention` Postgres enum (Phase 3). */
export const INTENTIONS = [
  "long_term",
  "long_term_open_short",
  "figuring_out",
  "friends_first",
] as const;
export type Intention = (typeof INTENTIONS)[number];

/** Editorial "issue" personas used to title each daily edition. */
export const EDITION_THEMES = [
  "romantic",
  "wanderer",
  "foodie",
  "night_owl",
  "bookworm",
  "homebody",
  "adventurer",
] as const;
export type EditionTheme = (typeof EDITION_THEMES)[number];
