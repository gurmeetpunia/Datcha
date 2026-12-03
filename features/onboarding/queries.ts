import "server-only";
import { redirect } from "next/navigation";
import { product } from "@/config/product";
import { getMyProfile, type MyProfile } from "@/features/profile/queries";
import { ONBOARDING_STEPS, stepIndex, stepPath, type OnboardingStepSlug } from "./steps";

/** Whether a step's data is saved. Progress is derived from data, so onboarding resumes anywhere. */
export function isStepComplete(me: MyProfile, slug: OnboardingStepSlug): boolean {
  const { profile, preferences } = me;
  switch (slug) {
    case "name":
      return Boolean(profile.first_name && profile.birth_date);
    case "identity":
      return Boolean(profile.gender && preferences && preferences.genders.length > 0);
    case "place":
      return Boolean(profile.city && profile.intention);
    case "interests":
      return (
        me.interests.length >= product.profile.interests.min && me.interests.length <= product.profile.interests.max
      );
    case "photos":
      return me.photos.length >= product.profile.photos.min && me.photos.some((p) => p.is_primary);
    case "prompts":
      return me.prompts.length === product.profile.prompts.count;
  }
}

export function firstIncompleteStep(me: MyProfile): OnboardingStepSlug | "preview" {
  return ONBOARDING_STEPS.find((s) => !isStepComplete(me, s.slug))?.slug ?? "preview";
}

/**
 * Loads the profile for an onboarding step and bounces people who skip ahead
 * (going back to an earlier step is always allowed).
 */
export async function loadStep(slug: OnboardingStepSlug | "preview"): Promise<MyProfile> {
  const me = await getMyProfile();
  const first = firstIncompleteStep(me);
  if (stepIndex(slug) > stepIndex(first)) redirect(stepPath(first));
  return me;
}
