"use server";

import { product } from "@/config/product";
import { requireUser } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { MESSAGE_COLUMNS, mapMessages } from "./map";
import {
  earlierSchema,
  messageIdSchema,
  reactSchema,
  sendMessageSchema,
  voteSchema,
  type SendMessageInput,
} from "./schema";
import type { ChatMessage } from "./types";

export type ActionResult = { ok: true } | { ok: false; message: string };

/** Maps the database's message errors (see the messages triggers and policies) to friendly copy. */
function messageError(error: { code?: string; message?: string }): string {
  const message = error.message ?? "";
  if (message.includes("rate_limited")) return t("errors.messageLimit");
  if (message.includes("account_suspended")) return t("errors.accountSuspended");
  if (error.code === "42501" || message.includes("row-level security")) return t("errors.chatUnavailable");
  return t("errors.messageFailed");
}

/**
 * Sends a text or image message. The client picks the id, so the optimistic copy and the
 * Realtime echo are the same message. Membership, the 60/minute limit and replies staying
 * inside the match are enforced by Postgres.
 */
export async function sendMessage(input: SendMessageInput): Promise<ActionResult> {
  const parsed = sendMessageSchema.safeParse(input);
  if (!parsed.success) {
    const tooLong = parsed.error.issues.some((i) => i.code === "too_big");
    return {
      ok: false,
      message: tooLong ? t("errors.messageTooLong", { max: product.chat.messageMaxLength }) : t("errors.messageFailed"),
    };
  }
  const data = parsed.data;
  await requireUser();
  const supabase = await createClient();

  const { error } = await supabase.from("messages").insert({
    id: data.id,
    match_id: data.matchId,
    kind: data.kind,
    body: data.kind === "text" ? data.body : null,
    media_path: data.kind === "image" ? data.mediaPath : null,
    reply_to: data.replyTo,
  });
  // 23505: the same id twice (a retry after a slow response). It's already there.
  if (error && error.code !== "23505") {
    if (data.kind === "image") await supabase.storage.from("chat-media").remove([data.mediaPath]);
    return { ok: false, message: messageError(error) };
  }
  return { ok: true };
}

/** Votes in a poll. One vote per person; the trigger checks the option exists. */
export async function votePoll(input: { messageId: string; optionIndex: number }): Promise<ActionResult> {
  const parsed = voteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: t("errors.voteFailed") };
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("poll_votes")
    .insert({ message_id: parsed.data.messageId, option_index: parsed.data.optionIndex });
  if (error && error.code !== "23505") return { ok: false, message: t("errors.voteFailed") };
  return { ok: true };
}

/** Sets, changes or removes (emoji: null) your one reaction on a message. */
export async function react(input: { messageId: string; emoji: string | null }): Promise<ActionResult> {
  const parsed = reactSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: t("errors.reactFailed") };
  const user = await requireUser();
  const supabase = await createClient();
  const { messageId, emoji } = parsed.data;

  if (emoji === null) {
    const { error } = await supabase
      .from("message_reactions")
      .delete()
      .eq("message_id", messageId)
      .eq("user_id", user.id);
    return error ? { ok: false, message: t("errors.reactFailed") } : { ok: true };
  }

  // Only `emoji` may be updated (column grants), so update first and insert if there was none.
  const { data: updated, error: updateError } = await supabase
    .from("message_reactions")
    .update({ emoji })
    .eq("message_id", messageId)
    .eq("user_id", user.id)
    .select("message_id");
  if (updateError) return { ok: false, message: t("errors.reactFailed") };
  if (updated.length > 0) return { ok: true };

  const { error } = await supabase.from("message_reactions").insert({ message_id: messageId, emoji });
  return error ? { ok: false, message: t("errors.reactFailed") } : { ok: true };
}

/** Deletes one of your messages for both people. An image's file is removed from Storage too. */
export async function deleteMessage(messageId: string): Promise<ActionResult> {
  const parsed = messageIdSchema.safeParse(messageId);
  if (!parsed.success) return { ok: false, message: t("errors.deleteFailed") };
  const user = await requireUser();
  const supabase = await createClient();

  const { data: row } = await supabase
    .from("messages")
    .select("media_path")
    .eq("id", parsed.data)
    .eq("sender", user.id)
    .maybeSingle();

  const { error } = await supabase.rpc("delete_message", { p_message_id: parsed.data });
  if (error) return { ok: false, message: t("errors.deleteFailed") };
  if (row?.media_path) await supabase.storage.from("chat-media").remove([row.media_path]);
  return { ok: true };
}

/**
 * Marks the other person's messages in this chat as read (they see "Read"), and clears the
 * match's "New" badge. Called while the thread is on screen.
 */
export async function markRead(matchId: string): Promise<ActionResult> {
  const parsed = messageIdSchema.safeParse(matchId);
  if (!parsed.success) return { ok: false, message: t("errors.chatUnavailable") };
  const user = await requireUser();
  const supabase = await createClient();
  const [{ error }] = await Promise.all([
    supabase.rpc("mark_messages_read", { p_match_id: parsed.data }),
    supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", user.id)
      .eq("match_id", parsed.data)
      .is("read_at", null),
  ]);
  return error ? { ok: false, message: t("errors.chatUnavailable") } : { ok: true };
}

export type EarlierResult = { ok: true; messages: ChatMessage[]; hasEarlier: boolean } | { ok: false; message: string };

/** The page of messages before `before` (oldest first). */
export async function loadEarlier(input: { matchId: string; before: string }): Promise<EarlierResult> {
  const parsed = earlierSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: t("errors.messageFailed") };
  await requireUser();
  const supabase = await createClient();
  const { data: rows, error } = await supabase
    .from("messages")
    .select(MESSAGE_COLUMNS)
    .eq("match_id", parsed.data.matchId)
    .lt("created_at", parsed.data.before)
    .order("created_at", { ascending: false })
    .limit(product.chat.pageSize + 1);
  if (error) return { ok: false, message: t("errors.messageFailed") };
  const page = (rows ?? []).slice(0, product.chat.pageSize).reverse();
  return { ok: true, messages: await mapMessages(supabase, page), hasEarlier: (rows?.length ?? 0) > product.chat.pageSize };
}
