import type { Metadata } from "next";
import { StepFrame } from "@/features/onboarding/components/step-frame";
import { loadStep } from "@/features/onboarding/queries";
import { IdentityForm } from "@/features/profile/components/profile-forms";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("onboarding.steps.identity"), robots: { index: false } };

export default function Page() {
  return (
    <StepFrame title={t("onboarding.identity.title")}>
      <Content />
    </StepFrame>
  );
}

async function Content() {
  const me = await loadStep("identity");
  return (
    <IdentityForm
      mode="onboarding"
      backHref="/onboarding/name"
      defaults={{ gender: me.profile.gender, pronouns: me.profile.pronouns, showMe: me.preferences?.genders ?? [] }}
    />
  );
}
