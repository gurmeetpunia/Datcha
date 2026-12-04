"use server";

import { refresh } from "next/cache";
import type { ActionState } from "@/lib/action-state";
import { product } from "@/config/product";
import { isOnboarded, requireUser } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { isOwnPhotoPath, photoIdSchema, photoOrderSchema, photoPathSchema } from "./schema";

/**
 * Photo Server Actions. The browser uploads the compressed file straight to the
 * private `photos` bucket (Storage RLS limits it to the user's own folder);
 * these actions then record, reorder or delete the database rows.
 */

export async function registerPhoto(input: { path: string }): Promise<ActionState> {
  const user = await requireUser();
  const parsed = photoPathSchema.safeParse(input);
  if (!parsed.success || !isOwnPhotoPath(parsed.data.path, user.id)) {
    return { ok: false, message: t("errors.photoInvalid") };
  }

  const supabase = await createClient();
  const { count } = await supabase.from("photos").select("id", { count: "exact", head: true }).eq("user_id", user.id);
  const existing = count ?? 0;

  const { error } = await supabase.from("photos").insert({
    user_id: user.id,
    path: parsed.data.path,
    position: existing,
    is_primary: existing === 0,
  });

  if (error) {
    // Don't leave an orphaned file behind if the row was rejected (e.g. the 6-photo cap).
    await supabase.storage.from("photos").remove([parsed.data.path]);
    return {
      ok: false,
      message: error.message.includes("photo_limit_reached")
        ? t("errors.photoLimit", { max: product.profile.photos.max })
        : t("errors.saveFailed"),
    };
  }
  refresh();
  return { ok: true };
}

export async function deletePhoto(input: { photoId: string }): Promise<ActionState> {
  const user = await requireUser();
  const parsed = photoIdSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: t("errors.photoInvalid") };

  const supabase = await createClient();

  // A published profile must keep the minimum number of photos.
  if (isOnboarded(user)) {
    const { count } = await supabase.from("photos").select("id", { count: "exact", head: true }).eq("user_id", user.id);
    if ((count ?? 0) <= product.profile.photos.min) {
      return { ok: false, message: t("errors.photosKeepMin", { min: product.profile.photos.min }) };
    }
  }

  const { data: deleted, error } = await supabase
    .from("photos")
    .delete()
    .eq("id", parsed.data.photoId)
    .eq("user_id", user.id)
    .select("path")
    .maybeSingle();
  if (error || !deleted) return { ok: false, message: t("errors.saveFailed") };

  await supabase.storage.from("photos").remove([deleted.path]);

  // Re-number what's left so positions stay 0..n-1 and there's always a primary.
  const { data: rest } = await supabase.from("photos").select("id").eq("user_id", user.id).order("position");
  if (rest && rest.length > 0) {
    await supabase.rpc("reorder_photos", { p_photo_ids: rest.map((p) => p.id) });
  }
  refresh();
  return { ok: true };
}

/** Saves a new order. The first photo becomes the primary one. */
export async function reorderPhotos(input: { photoIds: string[] }): Promise<ActionState> {
  await requireUser();
  const parsed = photoOrderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: t("errors.photoInvalid") };

  const supabase = await createClient();
  const { error } = await supabase.rpc("reorder_photos", { p_photo_ids: parsed.data.photoIds });
  if (error) return { ok: false, message: t("errors.saveFailed") };
  refresh();
  return { ok: true };
}
