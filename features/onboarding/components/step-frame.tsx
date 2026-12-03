import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { t } from "@/lib/i18n";

export function FormSkeleton() {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label={t("shell.loading")}>
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="ml-auto h-14 w-40 rounded-full" />
    </div>
  );
}

/**
 * One onboarding question per screen. The title is static (prerendered);
 * the form reads the session, so it streams in behind Suspense.
 */
export function StepFrame({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-4xl leading-tight font-semibold text-strong sm:text-5xl">{title}</h1>
        {intro ? <p className="text-muted-foreground">{intro}</p> : null}
      </header>
      <Suspense fallback={<FormSkeleton />}>{children}</Suspense>
    </section>
  );
}
