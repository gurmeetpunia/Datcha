import type { Metadata } from "next";
import Link from "next/link";
import { EditionCard } from "@/components/ui/edition-card";
import { PublishButton } from "@/features/onboarding/components/publish-button";
import { StepFrame } from "@/features/onboarding/components/step-frame";
import { loadStep } from "@/features/onboarding/queries";
import { ONBOARDING_STEPS, stepPath } from "@/features/onboarding/steps";
import { toPublicProfile } from "@/features/profile/queries";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("onboarding.preview.title"), robots: { index: false } };

export default function Page() {
  return (
    <StepFrame title={t("onboarding.preview.title")} intro={t("onboarding.preview.subtitle")}>
      <Content />
    </StepFrame>
  );
}

async function Content() {
  const me = await loadStep("preview");
  const profile = toPublicProfile(me);
  return (
    <div className="flex flex-col gap-6">
      {profile ? <EditionCard profile={profile} /> : <p className="text-destructive">{t("profile.incomplete")}</p>}
      <nav aria-label={t("onboarding.preview.edit")} className="flex flex-wrap gap-2">
        {ONBOARDING_STEPS.map((step) => (
          <Link
            key={step.slug}
            href={stepPath(step.slug)}
            className="inline-flex min-h-11 items-center rounded-full border border-champagne bg-card px-4 text-sm font-medium hover:bg-muted dark:border-border"
          >
            {t("onboarding.preview.edit")}: {t(step.titleKey)}
          </Link>
        ))}
      </nav>
      <PublishButton />
    </div>
  );
}
