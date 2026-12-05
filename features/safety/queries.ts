import "server-only";
import { cache } from "react";
import { product } from "@/config/product";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export type BlockedPerson = { id: string; name: string; blockedAt: string };

/** People you've blocked (they're hidden from public_profiles, so names come from my_blocks()). */
export const getBlocked = cache(async (): Promise<BlockedPerson[]> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_blocks");
  if (error) throw error;
  return (data ?? []).map((b) => ({ id: b.user_id, name: b.first_name ?? "", blockedAt: b.blocked_at }));
});

/** Whether the signed-in user is an admin. Decided in Postgres (private.admins), never by the client. */
export const getIsAdmin = cache(async (): Promise<boolean> => {
  await requireUser();
  const supabase = await createClient();
  const { data } = await supabase.rpc("is_admin");
  return data === true;
});

export type ReportStatus = Database["public"]["Enums"]["report_status"];
type ReportRow = Database["public"]["Functions"]["admin_reports"]["Returns"][number];
export type AdminReport = ReportRow & { photoUrl: string | null; mediaUrl: string | null };

/**
 * The moderation queue. admin_reports() raises for non-admins. Reported photos and chat images
 * are signed here: storage lets admins read only files that are the subject of a report.
 */
export async function getAdminReports(status: ReportStatus): Promise<AdminReport[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_reports", { p_status: status });
  if (error) throw error;
  const rows = data ?? [];

  const photoPaths = rows.flatMap((r) => (r.photo_path && !r.photo_path.startsWith("seed/") ? [r.photo_path] : []));
  const mediaPaths = rows.flatMap((r) => (r.message_media_path ? [r.message_media_path] : []));
  const ttl = product.chat.mediaUrlTtlSeconds;
  const [photos, media] = await Promise.all([
    photoPaths.length ? supabase.storage.from("photos").createSignedUrls(photoPaths, ttl) : null,
    mediaPaths.length ? supabase.storage.from("chat-media").createSignedUrls(mediaPaths, ttl) : null,
  ]);
  const signed = new Map<string, string>();
  for (const s of [...(photos?.data ?? []), ...(media?.data ?? [])]) {
    if (s.path && s.signedUrl) signed.set(s.path, s.signedUrl);
  }

  return rows.map((r) => ({
    ...r,
    photoUrl: r.photo_path ? (r.photo_path.startsWith("seed/") ? `/${r.photo_path}` : (signed.get(r.photo_path) ?? null)) : null,
    mediaUrl: r.message_media_path ? (signed.get(r.message_media_path) ?? null) : null,
  }));
}
