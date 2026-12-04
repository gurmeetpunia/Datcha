import type { City, Intention } from "@/config/product";

/**
 * UI-facing domain shapes, mapped from the generated Supabase types (`types/database.ts`),
 * mainly the `public_profiles` view (features/discover/map.ts).
 */
export type ProfilePhoto = {
  id: string;
  src: string;
  alt: string;
};

export type ProfilePrompt = {
  /** The catalogue prompt id (`prompts.id`) as a string. Unique within one profile. */
  id: string;
  question: string;
  answer: string;
};

export type PublicProfile = {
  id: string;
  firstName: string;
  age: number;
  pronouns: string | null;
  city: City;
  job: string | null;
  bio: string | null;
  intention: Intention;
  isVerified: boolean;
  /** Sample profile from supabase/seed.sql. The UI labels these. */
  isSeed: boolean;
  photos: ProfilePhoto[];
  interests: string[];
  prompts: ProfilePrompt[];
};

/** What a postcard like points at. Mirrors `swipes.liked_item` (prompt ids are catalogue ids). */
export type LikedItem = { type: "photo"; id: string } | { type: "prompt"; id: string };

export type SwipeKind = "like" | "super" | "pass";
