import "server-only";
import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Signed photo URLs live this long. Pages re-sign on every render. */
export const SIGNED_URL_TTL_SECONDS = 60 * 60;

/**
 * URLs for photo paths, keyed by path. Seed photos (`seed/NN-K.svg`) are static files in
 * /public/seed; everything else is signed from the private `photos` bucket, which only works
 * for photos the caller may see (storage RLS mirrors can_view_profile).
 */
export async function photoUrls(supabase: Supabase, paths: string[]): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  const toSign: string[] = [];
  for (const path of new Set(paths)) {
    if (path.startsWith("seed/")) urls.set(path, `/${path}`);
    else toSign.push(path);
  }
  if (toSign.length > 0) {
    const { data } = await supabase.storage.from("photos").createSignedUrls(toSign, SIGNED_URL_TTL_SECONDS);
    for (const signed of data ?? []) {
      if (signed.path && signed.signedUrl) urls.set(signed.path, signed.signedUrl);
    }
  }
  return urls;
}
