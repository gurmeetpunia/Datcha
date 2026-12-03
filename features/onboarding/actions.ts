"use server";

import { redirect } from "next/navigation";
import { product } from "@/config/product";
import { getMyProfile } from "@/features/profile/queries";
import type { ActionState } from "@/lib/action-state";
import { t } from "@/lib/i18n";
import { stepPath } from "./steps";

/** Step 5 has no form of its own: photos save as they upload. This only checks the minimum. */
export async function continueFromPhotos(): Promise<ActionState> {
  const me = await getMyProfile();
  if (me.photos.length < product.profile.photos.min) {
    return { ok: false, message: t("errors.photosMin", { min: product.profile.photos.min }) };
  }
  redirect(stepPath("prompts"));
}

