import "server-only";
import { cache } from "react";
import { z } from "zod";
import { mapPublicProfiles } from "@/features/discover/map";
import { getMyProfile, toPublicProfile } from "@/features/profile/queries";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { PublicProfile } from "@/types/domain";

export type ReceivedLike = {
  profile: PublicProfile;
  kind: "like" | "super";
  note: string | null;
  /** Which of YOUR photos or answers they liked; null for a plain like. */
  subject: { type: "photo"; src: string; alt: string } | { type: "prompt"; question: string; answer: string } | null;
  createdAt: string;
};

const likedItem = z.union([
  z.object({ type: z.literal("photo"), id: z.string() }),
  z.object({ type: z.literal("prompt"), id: z.union([z.number(), z.string()]) }),
]);

/**
 * People who liked you and are still waiting on your answer: not passed, not liked back (which
 * would be a match). Only profiles you may see come through (public_profiles hides paused and
 * blocked people), newest first.
 */
export const getReceivedLikes = cache(async (): Promise<ReceivedLike[]> => {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: likes, error } = await supabase
    .from("swipes")
    .select("actor, kind, note, liked_item, created_at")
    .eq("target", user.id)
    .in("kind", ["like", "super"])
    .order("created_at", { ascending: false });
  if (error) throw error;
  if (!likes?.length) return [];

  const actorIds = likes.map((l) => l.actor);
  const [{ data: answered }, { data: rows, error: profilesError }, me] = await Promise.all([
    supabase.from("swipes").select("target").eq("actor", user.id).in("target", actorIds),
    supabase.from("public_profiles").select("*").in("id", actorIds),
    getMyProfile(),
  ]);
  const mine = toPublicProfile(me);
  if (profilesError) throw profilesError;

  const decided = new Set((answered ?? []).map((s) => s.target));
  const profiles = new Map((await mapPublicProfiles(supabase, rows ?? [])).map((p) => [p.id, p]));

  return likes.flatMap((like) => {
    const profile = profiles.get(like.actor);
    if (!profile || decided.has(like.actor) || like.kind === "pass") return [];

    const item = likedItem.safeParse(like.liked_item).data;
    let subject: ReceivedLike["subject"] = null;
    if (item?.type === "photo") {
      const photo = mine?.photos.find((p) => p.id === item.id);
      if (photo) subject = { type: "photo", src: photo.src, alt: photo.alt };
    } else if (item?.type === "prompt") {
      const prompt = mine?.prompts.find((p) => p.id === String(item.id));
      if (prompt) subject = { type: "prompt", question: prompt.question, answer: prompt.answer };
    }

    return [{ profile, kind: like.kind, note: like.note, subject, createdAt: like.created_at }];
  });
});
