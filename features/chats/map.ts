import "server-only";
import { product } from "@/config/product";
import type { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database";
import type { ChatMessage } from "./types";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export const MESSAGE_COLUMNS =
  "id, sender, kind, body, media_path, poll_options, reply_to, created_at, read_at, deleted_at" as const;

type MessageRow = Pick<
  Tables<"messages">,
  "id" | "sender" | "kind" | "body" | "media_path" | "poll_options" | "reply_to" | "created_at" | "read_at" | "deleted_at"
>;

/**
 * Turns message rows into thread messages: loads their reactions and poll votes in two queries
 * and signs every chat image in one call. RLS limits all of it to the caller's own matches.
 */
export async function mapMessages(supabase: Supabase, rows: MessageRow[]): Promise<ChatMessage[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const paths = rows.flatMap((r) => (r.media_path && !r.deleted_at ? [r.media_path] : []));

  const [{ data: reactions }, { data: votes }, signed] = await Promise.all([
    supabase.from("message_reactions").select("message_id, user_id, emoji").in("message_id", ids),
    supabase.from("poll_votes").select("message_id, user_id, option_index").in("message_id", ids),
    paths.length > 0
      ? supabase.storage.from("chat-media").createSignedUrls(paths, product.chat.mediaUrlTtlSeconds)
      : Promise.resolve({ data: [] as { path: string | null; signedUrl: string }[] }),
  ]);

  const urls = new Map((signed.data ?? []).flatMap((s) => (s.path && s.signedUrl ? [[s.path, s.signedUrl] as const] : [])));

  return rows.map((r) => ({
    id: r.id,
    senderId: r.sender,
    kind: r.kind,
    body: r.deleted_at ? null : r.body,
    mediaPath: r.deleted_at ? null : r.media_path,
    imageUrl: r.media_path && !r.deleted_at ? (urls.get(r.media_path) ?? null) : null,
    pollOptions: r.deleted_at ? null : r.poll_options,
    replyToId: r.reply_to,
    createdAt: r.created_at,
    readAt: r.read_at,
    deleted: r.deleted_at !== null,
    reactions: (reactions ?? [])
      .filter((x) => x.message_id === r.id)
      .map((x) => ({ userId: x.user_id, emoji: x.emoji })),
    votes: (votes ?? [])
      .filter((x) => x.message_id === r.id)
      .map((x) => ({ userId: x.user_id, optionIndex: x.option_index })),
  }));
}
