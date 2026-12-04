import "server-only";
import { cache } from "react";
import { product } from "@/config/product";
import { mapPublicProfiles } from "@/features/discover/map";
import { getMyProfile, toPublicProfile } from "@/features/profile/queries";
import { requireUser } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { MESSAGE_COLUMNS, mapMessages } from "./map";
import { replyChipsFor } from "./reply-chips";
import type { Conversation, Thread } from "./types";

type Last = {
  kind: string | null;
  body: string | null;
  sender: string | null;
  deleted: boolean | null;
};

function previewOf(last: Last, myId: string): string {
  if (!last.kind) return "";
  const text = last.deleted
    ? t("chat.messageDeleted")
    : last.kind === "image"
      ? t("chat.previewPhoto")
      : last.kind === "poll"
        ? t("chat.previewPoll", { question: last.body ?? "" })
        : (last.body ?? "");
  return last.sender === myId ? t("chat.previewYou", { text }) : text;
}

/** Your conversations, most recent first: one RPC for the list, one view query for the people. */
export const getConversations = cache(async (): Promise<Conversation[]> => {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: rows, error } = await supabase.rpc("list_conversations");
  if (error) throw error;
  if (!rows?.length) return [];

  const { data: people, error: peopleError } = await supabase
    .from("public_profiles")
    .select("*")
    .in(
      "id",
      rows.map((r) => r.other_id),
    );
  if (peopleError) throw peopleError;
  const profiles = new Map((await mapPublicProfiles(supabase, people ?? [])).map((p) => [p.id, p]));

  return rows.flatMap((r) => {
    const other = profiles.get(r.other_id);
    if (!other) return [];
    return [
      {
        matchId: r.match_id,
        other,
        at: r.last_message_at ?? r.matched_at,
        preview: previewOf(
          { kind: r.last_kind, body: r.last_body, sender: r.last_sender, deleted: r.last_deleted },
          user.id,
        ),
        unread: r.unread,
        isNew: r.is_new,
      },
    ];
  });
});

/**
 * One thread: the match (RLS returns only active matches you're in), both people, and the
 * latest page of messages. Returns null when the chat isn't yours or no longer exists.
 */
export const getThread = cache(async (matchId: string): Promise<Thread | null> => {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: match } = await supabase
    .from("matches")
    .select("id, user_a, user_b, created_at")
    .eq("id", matchId)
    .maybeSingle();
  if (!match) return null;
  const otherId = match.user_a === user.id ? match.user_b : match.user_a;
  if (!otherId) return null;

  const [{ data: otherRow }, mine, { data: rows, error }] = await Promise.all([
    supabase.from("public_profiles").select("*").eq("id", otherId).maybeSingle(),
    getMyProfile(),
    supabase
      .from("messages")
      .select(MESSAGE_COLUMNS)
      .eq("match_id", matchId)
      .order("created_at", { ascending: false })
      .limit(product.chat.pageSize + 1),
  ]);
  if (error) throw error;
  if (!otherRow) return null;

  const [other] = await mapPublicProfiles(supabase, [otherRow]);
  const me = toPublicProfile(mine);
  if (!other || !me) return null;

  const page = (rows ?? []).slice(0, product.chat.pageSize).reverse();
  const messages = await mapMessages(supabase, page);
  const iHaveWritten = messages.some((m) => m.senderId === user.id && (m.kind === "text" || m.kind === "image"));

  return {
    matchId,
    matchedAt: match.created_at,
    me: { id: user.id, name: me.firstName, photo: me.photos[0] ?? null },
    other: { id: other.id, name: other.firstName, photo: other.photos[0] ?? null, profile: other },
    messages,
    hasEarlier: (rows?.length ?? 0) > product.chat.pageSize,
    replyChips: iHaveWritten ? [] : replyChipsFor(other, me.interests),
  };
});
