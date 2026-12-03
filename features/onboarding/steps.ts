import type { MessageKey } from "@/lib/i18n";

/** The six onboarding steps, in order. Each is its own static route. */
export const ONBOARDING_STEPS = [
  { slug: "name", titleKey: "onboarding.steps.name" },
  { slug: "identity", titleKey: "onboarding.steps.identity" },
  { slug: "place", titleKey: "onboarding.steps.place" },
  { slug: "interests", titleKey: "onboarding.steps.interests" },
  { slug: "photos", titleKey: "onboarding.steps.photos" },
  { slug: "prompts", titleKey: "onboarding.steps.prompts" },
] as const satisfies readonly { slug: string; titleKey: MessageKey }[];

export type OnboardingStepSlug = (typeof ONBOARDING_STEPS)[number]["slug"];

export function stepPath(slug: OnboardingStepSlug | "preview"): string {
  return `/onboarding/${slug}`;
}

export function stepIndex(slug: OnboardingStepSlug | "preview"): number {
  if (slug === "preview") return ONBOARDING_STEPS.length;
  return ONBOARDING_STEPS.findIndex((s) => s.slug === slug);
}

export function nextStep(slug: OnboardingStepSlug): OnboardingStepSlug | "preview" {
  const next = ONBOARDING_STEPS[stepIndex(slug) + 1];
  return next ? next.slug : "preview";
}
