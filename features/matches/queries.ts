import "server-only";
import { cache } from "react";
import { mapPublicProfiles } from "@/features/discover/map";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { PublicProfile } from "@/types/domain";

export type MatchSummary = {
  matchId: string;
  profile: PublicProfile;
  /** The match notification hasn't been read yet (it's read when the chat opens). */
  isNew: boolean;
  createdAt: string;
};

/** Your active matches, most recent activity first. RLS returns only active ones you're in. */
export const getMatches = cache(async (): Promise<MatchSummary[]> => {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: matches, error } = await supabase
    .from("matches")
    .select("id, user_a, user_b, created_at, last_message_at")
    .order("last_message_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  if (!matches?.length) return [];

  const otherOf = (m: (typeof matches)[number]) => (m.user_a === user.id ? m.user_b : m.user_a);
  const otherIds = matches.map(otherOf).filter((id): id is string => id !== null);

  const [{ data: rows, error: profilesError }, { data: unread }] = await Promise.all([
    supabase.from("public_profiles").select("*").in("id", otherIds),
    supabase
      .from("notifications")
      .select("match_id")
      .eq("kind", "match")
      .is("read_at", null)
      .in(
        "match_id",
        matches.map((m) => m.id),
      ),
  ]);
  if (profilesError) throw profilesError;

  const profiles = new Map((await mapPublicProfiles(supabase, rows ?? [])).map((p) => [p.id, p]));
  const unreadIds = new Set((unread ?? []).map((n) => n.match_id));

  return matches.flatMap((m) => {
    const otherId = otherOf(m);
    const profile = otherId ? profiles.get(otherId) : undefined;
    return profile ? [{ matchId: m.id, profile, isNew: unreadIds.has(m.id), createdAt: m.created_at }] : [];
  });
});
