import type { Metadata } from "next";
import { StepFrame } from "@/features/onboarding/components/step-frame";
import { loadStep } from "@/features/onboarding/queries";
import { PlaceForm } from "@/features/profile/components/profile-forms";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("onboarding.steps.place"), robots: { index: false } };

export default function Page() {
  return (
    <StepFrame title={t("onboarding.place.title")}>
      <Content />
    </StepFrame>
  );
}

async function Content() {
  const me = await loadStep("place");
  return (
    <PlaceForm
      mode="onboarding"
      backHref="/onboarding/identity"
      defaults={{ city: me.profile.city, intention: me.profile.intention }}
    />
  );
}
