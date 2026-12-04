import "server-only";
import { cache } from "react";
import { EDITION_THEMES, product, type EditionTheme } from "@/config/product";
import { mapPublicProfiles } from "@/features/discover/map";
import { getMyProfile, toPublicProfile } from "@/features/profile/queries";
import { requireUser } from "@/lib/auth";
import { editionDate, editionStartsAt } from "@/lib/dates";
import { editionIssueLabel } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { ProfilePhoto, PublicProfile } from "@/types/domain";

export type Edition =
  /** Nobody suits both sides yet, so no edition was stored today. */
  | { state: "none" }
  | {
      state: "ready";
      issueLabel: string;
      /** Profiles not yet decided on, in edition order. Empty = "That's today's edition". */
      profiles: PublicProfile[];
      /** Size of the whole edition, for "3 of 8". */
      total: number;
      /** Today's free undo hasn't been used yet. */
      undoLeft: boolean;
      /** There's already a pass from this edition day that could be undone. */
      hasPassToday: boolean;
    };

function isTheme(value: string): value is EditionTheme {
  return (EDITION_THEMES as readonly string[]).includes(value);
}

/** Today's edition for the signed-in user (built on first visit by the get_edition RPC). */
export const getEdition = cache(async (): Promise<Edition> => {
  const user = await requireUser();
  const supabase = await createClient();
  const date = editionDate();

  const { data: rows, error } = await supabase.rpc("get_edition", { p_date: date });
  if (error) throw error;

  const [{ data: edition }, { count: undosToday }, { count: passesToday }] = await Promise.all([
    supabase.from("editions").select("theme, issue_number, profile_ids").eq("date", date).maybeSingle(),
    supabase.from("pass_undos").select("*", { count: "exact", head: true }).eq("date", date),
    supabase
      .from("swipes")
      .select("*", { count: "exact", head: true })
      .eq("actor", user.id)
      .eq("kind", "pass")
      .gte("created_at", editionStartsAt(date)),
  ]);

  if (!edition) return { state: "none" };

  return {
    state: "ready",
    issueLabel: editionIssueLabel(edition.issue_number, isTheme(edition.theme) ? edition.theme : "romantic"),
    profiles: await mapPublicProfiles(supabase, rows ?? []),
    total: edition.profile_ids.length,
    undoLeft: (undosToday ?? 0) < product.undo.freePassUndosPerDay,
    hasPassToday: (passesToday ?? 0) > 0,
  };
});

export type Viewer = { name: string; photo: ProfilePhoto | null };

/** The signed-in user's name and main photo, for the match postcard. */
export const getViewer = cache(async (): Promise<Viewer> => {
  const me = toPublicProfile(await getMyProfile());
  return { name: me?.firstName ?? "", photo: me?.photos[0] ?? null };
});
