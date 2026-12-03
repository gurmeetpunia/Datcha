import type { City, Intention } from "@/config/product";

/**
 * UI-facing domain shapes. In Phase 3 these are mapped from the generated
 * Supabase types (`types/database.ts`) for the `public_profiles` view.
 */
export type ProfilePhoto = {
  id: string;
  src: string;
  alt: string;
};

export type ProfilePrompt = {
  id: string;
  question: string;
  answer: string;
};

export type PublicProfile = {
  id: string;
  firstName: string;
  age: number;
  city: City;
  job: string | null;
  bio: string | null;
  intention: Intention;
  isVerified: boolean;
  photos: ProfilePhoto[];
  interests: string[];
  prompts: ProfilePrompt[];
};

/** What a postcard like points at. Mirrors `swipes.liked_item` jsonb. */
export type LikedItem = { type: "photo"; id: string } | { type: "prompt"; id: string };

export type SwipeKind = "like" | "super" | "pass";
