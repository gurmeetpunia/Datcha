import type { Metadata } from "next";
import { StepFrame } from "@/features/onboarding/components/step-frame";
import { loadStep } from "@/features/onboarding/queries";
import { product } from "@/config/product";
import { ContinueFromPhotos } from "@/features/onboarding/components/continue-from-photos";
import { PhotoManager } from "@/features/profile/components/photo-manager";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("onboarding.steps.photos"), robots: { index: false } };

export default function Page() {
  return (
    <StepFrame title={t("onboarding.photos.title", { min: product.profile.photos.min, max: product.profile.photos.max })}>
      <Content />
    </StepFrame>
  );
}

async function Content() {
  const me = await loadStep("photos");
  return (
    <div className="flex flex-col gap-8">
      <PhotoManager userId={me.userId} photos={me.photos.map((p) => ({ id: p.id, url: p.url }))} />
      <ContinueFromPhotos />
    </div>
  );
}
