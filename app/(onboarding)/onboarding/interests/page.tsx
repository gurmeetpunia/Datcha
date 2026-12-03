import type { Metadata } from "next";
import { StepFrame } from "@/features/onboarding/components/step-frame";
import { loadStep } from "@/features/onboarding/queries";
import { product } from "@/config/product";
import { InterestsForm } from "@/features/profile/components/profile-forms";
import { getInterestCatalogue } from "@/features/profile/queries";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("onboarding.steps.interests"), robots: { index: false } };

export default function Page() {
  return (
    <StepFrame title={t("onboarding.interests.title", product.profile.interests)}>
      <Content />
    </StepFrame>
  );
}

async function Content() {
  const [me, catalogue] = await Promise.all([loadStep("interests"), getInterestCatalogue()]);
  return (
    <InterestsForm
      mode="onboarding"
      backHref="/onboarding/place"
      catalogue={catalogue}
      selectedIds={me.interests.map((i) => i.id)}
    />
  );
}
