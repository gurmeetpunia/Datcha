import type { Metadata } from "next";
import { StepFrame } from "@/features/onboarding/components/step-frame";
import { loadStep } from "@/features/onboarding/queries";
import { PromptsForm } from "@/features/profile/components/profile-forms";
import { getPromptCatalogue } from "@/features/profile/queries";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("onboarding.steps.prompts"), robots: { index: false } };

export default function Page() {
  return (
    <StepFrame title={t("onboarding.prompts.title")}>
      <Content />
    </StepFrame>
  );
}

async function Content() {
  const [me, catalogue] = await Promise.all([loadStep("prompts"), getPromptCatalogue()]);
  return <PromptsForm mode="onboarding" backHref="/onboarding/photos" catalogue={catalogue} current={me.prompts} />;
}
