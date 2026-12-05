"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { swipeSchema, type SwipeInput } from "./schema";

export type SwipeResult =
  | { ok: true; /** Set when this like completed a match. */ matchId: string | null }
  | { ok: false; message: string };

/** Maps the database's swipe errors (see the swipes triggers) to friendly copy. */
function swipeError(error: { code?: string; message?: string }): string {
  const message = error.message ?? "";
  if (message.includes("rate_limited")) return t("errors.swipeLimit");
  if (message.includes("account_suspended")) return t("errors.accountSuspended");
  if (message.includes("swipe_target_unavailable") || message.includes("liked_item_invalid")) {
    return t("errors.swipeUnavailable");
  }
  return t("errors.swipeFailed");
}

/**
 * Records a pass, like or super. The database decides everything else: it checks the target was
 * in your edition (or liked you), enforces the daily limit, and creates the match when the like
 * is mutual. Returns the match id so the client can show the match moment.
 */
export async function swipe(input: SwipeInput): Promise<SwipeResult> {
  const parsed = swipeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: t("errors.swipeFailed") };
  const { targetId, kind, likedItem, note } = parsed.data;

  const user = await requireUser();
  const supabase = await createClient();

  const { error } = await supabase.from("swipes").insert({
    target: targetId,
    kind,
    liked_item: likedItem
      ? likedItem.type === "photo"
        ? { type: "photo", id: likedItem.id }
        : { type: "prompt", id: Number(likedItem.id) }
      : null,
    note: note === "" ? null : note,
  });

  // 23505: already decided on this person (a double tap or a second tab). Treat as done.
  if (error && error.code !== "23505") return { ok: false, message: swipeError(error) };
  if (kind === "pass") return { ok: true, matchId: null };

  const [a, b] = [user.id, targetId].sort();
  const { data: match } = await supabase
    .from("matches")
    .select("id")
    .eq("user_a", a!)
    .eq("user_b", b!)
    .maybeSingle();

  return { ok: true, matchId: match?.id ?? null };
}

export type UndoResult = { ok: true; targetId: string } | { ok: false; message: string };

/** Brings back the last pass from today's edition (free once a day), then re-renders the page. */
export async function undoPass(): Promise<UndoResult> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("undo_last_pass");
  if (error || !data) {
    const message = error?.message ?? "";
    return {
      ok: false,
      message: message.includes("undo_limit_reached")
        ? t("errors.undoUsed")
        : message.includes("nothing_to_undo")
          ? t("errors.nothingToUndo")
          : t("errors.swipeFailed"),
    };
  }
  refresh();
  return { ok: true, targetId: data };
}
