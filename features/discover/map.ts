import "server-only";
import { z } from "zod";
import { isCity } from "@/lib/format";
import { t } from "@/lib/i18n";
import { photoUrls } from "@/lib/photo-urls";
import type { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import type { PublicProfile } from "@/types/domain";

type Supabase = Awaited<ReturnType<typeof createClient>>;
export type PublicProfileRow = Database["public"]["Views"]["public_profiles"]["Row"];

// The view's jsonb columns, validated rather than cast.
const photosJson = z.array(
  z.object({ id: z.string(), path: z.string(), position: z.number(), is_primary: z.boolean() }),
);
const interestsJson = z.array(z.object({ slug: z.string(), label: z.string() }));
const promptsJson = z.array(
  z.object({ prompt_id: z.number(), text: z.string(), answer: z.string(), position: z.number() }),
);

/**
 * Maps public_profiles rows to PublicProfile, signing every photo in one batch.
 * Rows missing required fields (never expected for onboarded profiles) are dropped.
 */
export async function mapPublicProfiles(supabase: Supabase, rows: PublicProfileRow[]): Promise<PublicProfile[]> {
  const parsed = rows.map((row) => ({
    row,
    photos: photosJson.safeParse(row.photos).data ?? [],
    interests: interestsJson.safeParse(row.interests).data ?? [],
    prompts: promptsJson.safeParse(row.prompts).data ?? [],
  }));

  const urls = await photoUrls(
    supabase,
    parsed.flatMap((p) => p.photos.map((photo) => photo.path)),
  );

  return parsed.flatMap(({ row, photos, interests, prompts }) => {
    if (!row.id || !row.first_name || row.age == null || !row.city || !isCity(row.city) || !row.intention) {
      return [];
    }
    const name = row.first_name;
    const ordered = [...photos].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.position - b.position);
    return [
      {
        id: row.id,
        firstName: name,
        age: row.age,
        pronouns: row.pronouns,
        city: row.city,
        job: row.job,
        bio: row.bio,
        intention: row.intention,
        isVerified: row.is_verified ?? false,
        isSeed: row.is_seed ?? false,
        photos: ordered.flatMap((photo, index) => {
          const src = urls.get(photo.path);
          return src ? [{ id: photo.id, src, alt: t("profile.photoAlt", { name, index: index + 1 }) }] : [];
        }),
        interests: interests.map((i) => i.label),
        prompts: [...prompts]
          .sort((a, b) => a.position - b.position)
          .map((p) => ({ id: String(p.prompt_id), question: p.text, answer: p.answer })),
      },
    ];
  });
}
