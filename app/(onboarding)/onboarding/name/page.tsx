import type { Metadata } from "next";
import { StepFrame } from "@/features/onboarding/components/step-frame";
import { loadStep } from "@/features/onboarding/queries";
import { BasicsForm } from "@/features/profile/components/profile-forms";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("onboarding.steps.name"), robots: { index: false } };

export default function Page() {
  return (
    <StepFrame title={t("onboarding.name.title")}>
      <Content />
    </StepFrame>
  );
}

async function Content() {
  const me = await loadStep("name");
  return (
    <BasicsForm mode="onboarding" defaults={{ firstName: me.profile.first_name, birthDate: me.profile.birth_date }} />
  );
}
