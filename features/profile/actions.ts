"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { nextStep, stepPath, type OnboardingStepSlug } from "@/features/onboarding/steps";
import { formValues, fromZodError, type ActionState } from "@/lib/action-state";
import { requireUser } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import {
  aboutSchema,
  basicsSchema,
  identitySchema,
  interestsSchema,
  placeSchema,
  promptsSchema,
  visibilitySchema,
} from "./schema";

/**
 * Profile-saving Server Actions. Each re-checks the user, validates with Zod,
 * writes under RLS, and then either moves onboarding forward (mode=onboarding)
 * or refreshes the page (mode=edit, used by /me).
 */

type Mode = "onboarding" | "edit";

function modeOf(formData: FormData): Mode {
  return formData.get("mode") === "edit" ? "edit" : "onboarding";
}

function done(mode: Mode, step: OnboardingStepSlug): ActionState {
  if (mode === "onboarding") redirect(stepPath(nextStep(step)));
  refresh();
  return { ok: true, message: t("profile.saved") };
}

function dbError(error: { code?: string; message?: string }): ActionState {
  // 23514 = CHECK violation (e.g. the 18+ birth date rule enforced by Postgres).
  if (error.code === "23514" && error.message?.includes("birth_date")) {
    return { ok: false, fieldErrors: { birthDate: [t("errors.under18", { minAge: 18 })] } };
  }
  // A moderator suspended this account; Postgres keeps it paused (DECISIONS 038).
  if (error.message?.includes("account_suspended")) return { ok: false, message: t("errors.accountSuspended") };
  return { ok: false, message: t("errors.saveFailed") };
}

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "");

export async function saveBasics(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = basicsSchema.safeParse({ firstName: text(formData, "firstName"), birthDate: text(formData, "birthDate") });
  if (!parsed.success) return fromZodError(parsed.error, formValues(formData));

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ first_name: parsed.data.firstName, birth_date: parsed.data.birthDate })
    .eq("id", user.id);
  if (error) return dbError(error);
  return done(modeOf(formData), "name");
}

export async function saveIdentity(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = identitySchema.safeParse({
    gender: text(formData, "gender"),
    pronouns: text(formData, "pronouns"),
    showMe: formData.getAll("showMe").map(String),
  });
  if (!parsed.success) return fromZodError(parsed.error, formValues(formData));

  const supabase = await createClient();
  const [profileRes, prefsRes] = await Promise.all([
    supabase.from("profiles").update({ gender: parsed.data.gender, pronouns: parsed.data.pronouns }).eq("id", user.id),
    supabase.from("preferences").update({ genders: parsed.data.showMe }).eq("user_id", user.id),
  ]);
  const error = profileRes.error ?? prefsRes.error;
  if (error) return dbError(error);
  return done(modeOf(formData), "identity");
}

export async function savePlace(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = placeSchema.safeParse({ city: text(formData, "city"), intention: text(formData, "intention") });
  if (!parsed.success) return fromZodError(parsed.error, formValues(formData));

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ city: parsed.data.city, intention: parsed.data.intention })
    .eq("id", user.id);
  if (error) return dbError(error);
  return done(modeOf(formData), "place");
}

export async function saveInterests(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = interestsSchema.safeParse({ interestIds: formData.getAll("interestIds").map(String) });
  if (!parsed.success) return fromZodError(parsed.error, formValues(formData));

  const supabase = await createClient();
  const ids = parsed.data.interestIds;
  // Remove deselected first so the 10-interest cap trigger never trips on a swap.
  const del = await supabase
    .from("profile_interests")
    .delete()
    .eq("user_id", user.id)
    .not("interest_id", "in", `(${ids.join(",")})`);
  if (del.error) return dbError(del.error);
  const ins = await supabase
    .from("profile_interests")
    .upsert(
      ids.map((interest_id) => ({ user_id: user.id, interest_id })),
      { onConflict: "user_id,interest_id", ignoreDuplicates: true },
    );
  if (ins.error) return dbError(ins.error);
  return done(modeOf(formData), "interests");
}

export async function savePrompts(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const prompts = [0, 1, 2].map((i) => ({
    promptId: text(formData, `promptId-${i}`),
    answer: text(formData, `answer-${i}`),
  }));
  const parsed = promptsSchema.safeParse({ prompts });
  if (!parsed.success) return fromZodError(parsed.error, formValues(formData));

  const supabase = await createClient();
  // Replace all three in two statements; the (user_id, prompt_id) unique key
  // means a straight upsert can collide when prompts swap positions.
  const del = await supabase.from("profile_prompts").delete().eq("user_id", user.id);
  if (del.error) return dbError(del.error);
  const ins = await supabase.from("profile_prompts").insert(
    parsed.data.prompts.map((p, position) => ({
      user_id: user.id,
      prompt_id: p.promptId,
      answer: p.answer,
      position,
    })),
  );
  if (ins.error) return dbError(ins.error);
  return done(modeOf(formData), "prompts");
}

export async function saveAbout(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = aboutSchema.safeParse({ job: text(formData, "job"), bio: text(formData, "bio") });
  if (!parsed.success) return fromZodError(parsed.error, formValues(formData));

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", user.id);
  if (error) return dbError(error);
  refresh();
  return { ok: true, message: t("profile.saved") };
}

export async function setVisibility(visibility: string): Promise<ActionState> {
  const user = await requireUser();
  const parsed = visibilitySchema.safeParse({ visibility });
  if (!parsed.success) return fromZodError(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ visibility: parsed.data.visibility }).eq("id", user.id);
  if (error) return dbError(error);
  refresh();
  return { ok: true };
}

/** Final onboarding gate: Postgres checks every requirement and sets onboarded_at. */
export async function completeOnboarding(): Promise<ActionState> {
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.rpc("complete_onboarding");
  if (error) return { ok: false, message: t("onboarding.incomplete") };
  // Re-issue the session so the new app_metadata.onboarded claim is in the cookie too.
  await supabase.auth.refreshSession();
  redirect("/discover");
}
