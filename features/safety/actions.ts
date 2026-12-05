"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { reportSchema, resolveSchema, type ReportInput } from "./schema";

export type SafetyResult = { ok: true } | { ok: false; message: string };

const uuid = z.uuid();

function reportError(message: string): string {
  if (message.includes("rate_limited")) return t("errors.reportLimit");
  if (message.includes("report_target_unavailable")) return t("errors.reportUnavailable");
  return t("errors.reportFailed");
}

/**
 * Files a report (and optionally blocks). Postgres checks you've actually come across this
 * person, that the message or photo is theirs, and the 10-a-day limit.
 */
export async function reportUser(input: ReportInput): Promise<SafetyResult> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: t("errors.reportFailed") };
  const { targetId, reason, details, messageId, photoId, alsoBlock } = parsed.data;
  await requireUser();
  const supabase = await createClient();

  const { error } = await supabase.from("reports").insert({
    target: targetId,
    reason,
    details: details === "" ? null : details,
    message_id: messageId,
    photo_id: photoId,
  });
  if (error) return { ok: false, message: reportError(error.message) };

  if (alsoBlock) {
    const { error: blockError } = await supabase.rpc("block_user", { p_target: targetId });
    if (blockError) return { ok: false, message: t("errors.blockFailed") };
  }
  return { ok: true };
}

/** Blocks someone: hides you from each other everywhere and closes any match. */
export async function blockUser(targetId: string): Promise<SafetyResult> {
  if (!uuid.safeParse(targetId).success) return { ok: false, message: t("errors.blockFailed") };
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.rpc("block_user", { p_target: targetId });
  return error ? { ok: false, message: t("errors.blockFailed") } : { ok: true };
}

/** Lifts a block. A match that was closed by the block stays closed. */
export async function unblockUser(targetId: string): Promise<SafetyResult> {
  if (!uuid.safeParse(targetId).success) return { ok: false, message: t("errors.unblockFailed") };
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.from("blocks").delete().eq("blocker", user.id).eq("blocked", targetId);
  return error ? { ok: false, message: t("errors.unblockFailed") } : { ok: true };
}

/** Leaves a match. The chat closes for both people. */
export async function unmatch(matchId: string): Promise<SafetyResult> {
  if (!uuid.safeParse(matchId).success) return { ok: false, message: t("errors.unmatchFailed") };
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.rpc("unmatch", { p_match_id: matchId });
  return error ? { ok: false, message: t("errors.unmatchFailed") } : { ok: true };
}

/**
 * Deletes the account. Storage files can't be deleted from SQL on Supabase, so your photos and
 * the chat images you sent are removed through the Storage API first; then delete_my_account()
 * clears your messages' content, closes matches and deletes the user (everything else cascades).
 */
export async function deleteAccount(confirmation: string): Promise<SafetyResult> {
  if (confirmation.trim() !== t("settings.deleteWord")) return { ok: false, message: t("errors.deleteWordMismatch") };
  const user = await requireUser();
  const supabase = await createClient();

  const [{ data: photoFiles }, { data: sentMedia }] = await Promise.all([
    supabase.storage.from("photos").list(user.id, { limit: 100 }),
    supabase.from("messages").select("media_path").eq("sender", user.id).not("media_path", "is", null),
  ]);
  const photoPaths = (photoFiles ?? []).map((f) => `${user.id}/${f.name}`);
  const mediaPaths = (sentMedia ?? []).flatMap((m) => (m.media_path ? [m.media_path] : []));
  if (photoPaths.length > 0) await supabase.storage.from("photos").remove(photoPaths);
  if (mediaPaths.length > 0) await supabase.storage.from("chat-media").remove(mediaPaths);

  const { error } = await supabase.rpc("delete_my_account");
  if (error) return { ok: false, message: t("errors.deleteAccountFailed") };

  await supabase.auth.signOut();
  redirect("/");
}

/** Admin: decide a report. Postgres refuses anyone who isn't in private.admins. */
export async function resolveReport(input: { reportId: string; action: string; note: string }): Promise<SafetyResult> {
  const parsed = resolveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: t("errors.adminFailed") };
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_resolve_report", {
    p_report_id: parsed.data.reportId,
    p_action: parsed.data.action,
    p_note: parsed.data.note,
  });
  return error ? { ok: false, message: t("errors.adminFailed") } : { ok: true };
}

/** Admin: lift a suspension. */
export async function reinstateUser(userId: string): Promise<SafetyResult> {
  if (!uuid.safeParse(userId).success) return { ok: false, message: t("errors.adminFailed") };
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_reinstate", { p_user: userId });
  return error ? { ok: false, message: t("errors.adminFailed") } : { ok: true };
}
