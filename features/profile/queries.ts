import "server-only";
import { cache } from "react";
import { requireUser } from "@/lib/auth";
import { ageFromBirthDate } from "@/lib/dates";
import { isCity } from "@/lib/format";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database";
import type { PublicProfile } from "@/types/domain";

/** Signed photo URLs live this long. Pages re-sign on every render. */
const SIGNED_URL_TTL_SECONDS = 60 * 60;

export type MyPhoto = Tables<"photos"> & { url: string | null };
export type MyPrompt = { promptId: number; question: string; answer: string; position: number };
export type MyProfile = {
  userId: string;
  profile: Tables<"profiles">;
  preferences: Tables<"preferences"> | null;
  photos: MyPhoto[];
  interests: { id: number; label: string }[];
  prompts: MyPrompt[];
};

/** Everything about the signed-in user's own profile, read under RLS. */
export const getMyProfile = cache(async (): Promise<MyProfile> => {
  const user = await requireUser();
  const supabase = await createClient();

  const [profileRes, prefsRes, photosRes, interestsRes, promptsRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("preferences").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("photos").select("*").eq("user_id", user.id).order("position"),
    supabase.from("profile_interests").select("interest_id, interests(id, label)").eq("user_id", user.id),
    supabase
      .from("profile_prompts")
      .select("prompt_id, answer, position, prompts(text)")
      .eq("user_id", user.id)
      .order("position"),
  ]);

  if (profileRes.error) throw profileRes.error;
  if (photosRes.error) throw photosRes.error;

  const photoRows = photosRes.data ?? [];
  let urls = new Map<string, string>();
  if (photoRows.length > 0) {
    const { data: signed } = await supabase.storage
      .from("photos")
      .createSignedUrls(
        photoRows.map((p) => p.path),
        SIGNED_URL_TTL_SECONDS,
      );
    urls = new Map((signed ?? []).flatMap((s) => (s.path && s.signedUrl ? [[s.path, s.signedUrl] as const] : [])));
  }

  return {
    userId: user.id,
    profile: profileRes.data,
    preferences: prefsRes.data ?? null,
    photos: photoRows.map((p) => ({ ...p, url: urls.get(p.path) ?? null })),
    interests: (interestsRes.data ?? []).flatMap((row) => (row.interests ? [row.interests] : [])),
    prompts: (promptsRes.data ?? []).map((row) => ({
      promptId: row.prompt_id,
      question: row.prompts?.text ?? "",
      answer: row.answer,
      position: row.position,
    })),
  };
});

export const getInterestCatalogue = cache(async () => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("interests").select("id, label, category").order("label");
  if (error) throw error;
  return data;
});

export const getPromptCatalogue = cache(async () => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("prompts").select("id, text").order("id");
  if (error) throw error;
  return data;
});

/**
 * Shapes the user's own profile exactly as others will see it (the same fields
 * public_profiles exposes in Phase 3: age, never birth date). Null if incomplete.
 */
export function toPublicProfile(me: MyProfile): PublicProfile | null {
  const { profile } = me;
  if (!profile.first_name || !profile.birth_date || !profile.city || !isCity(profile.city) || !profile.intention) {
    return null;
  }
  const name = profile.first_name;
  return {
    id: profile.id,
    firstName: name,
    age: ageFromBirthDate(profile.birth_date),
    pronouns: profile.pronouns,
    city: profile.city,
    job: profile.job,
    bio: profile.bio,
    intention: profile.intention,
    isVerified: profile.is_verified,
    isSeed: profile.is_seed,
    photos: me.photos
      .filter((p) => p.url && p.status !== "rejected")
      .map((p, index) => ({ id: p.id, src: p.url ?? "", alt: t("profile.photoAlt", { name, index: index + 1 }) })),
    interests: me.interests.map((i) => i.label),
    prompts: me.prompts.map((p) => ({ id: String(p.promptId), question: p.question, answer: p.answer })),
  };
}
