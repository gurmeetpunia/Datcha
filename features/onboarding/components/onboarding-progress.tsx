"use client";

import { usePathname } from "next/navigation";
import { ONBOARDING_STEPS } from "@/features/onboarding/steps";
import { t } from "@/lib/i18n";

/** Progress bar derived from the URL, so the layout stays static. */
export function OnboardingProgress() {
  const pathname = usePathname();
  const slug = pathname.split("/")[2] ?? "";
  const total = ONBOARDING_STEPS.length;
  const found = ONBOARDING_STEPS.findIndex((s) => s.slug === slug);
  const current = slug === "preview" ? total : found + 1;
  if (current <= 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        {slug === "preview" ? t("onboarding.preview.title") : t("onboarding.stepOf", { current, total })}
      </p>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={current}
        aria-label={t("onboarding.stepOf", { current, total })}
        className="h-1.5 w-full overflow-hidden rounded-full bg-champagne/60 dark:bg-night-raised"
      >
        <div
          className="h-full rounded-full bg-terracotta transition-[width] duration-300 ease-(--ease-soft)"
          style={{ width: `${(current / total) * 100}%` }}
        />
      </div>
    </div>
  );
}
