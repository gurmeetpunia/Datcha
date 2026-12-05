import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthForm } from "@/features/auth/components/auth-form";
import { getPublicEnv } from "@/lib/env";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("auth.title"), robots: { index: false } };

export default function AuthPage() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-8 px-5 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <Link href="/" aria-label={t("nav.home")} className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
          <Wordmark className="text-5xl" />
        </Link>
        <h1 className="font-display text-3xl font-semibold text-strong">{t("auth.title")}</h1>
        <p className="text-muted-foreground">{t("auth.subtitle")}</p>
      </div>
      <div className="rounded-[var(--radius-card)] border border-champagne bg-card p-6 shadow-warm dark:border-border">
        {/* Reads ?next and ?error, so it renders at request time behind Suspense. */}
        <Suspense
          fallback={
            // Same shape and height as AuthForm, so nothing jumps when it streams in.
            <div className="flex flex-col gap-6" role="status" aria-label={t("shell.loading")}>
              <div className="flex flex-col gap-3">
                <Skeleton className="h-5 w-16" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-14 w-full rounded-full" />
              </div>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-14 w-full rounded-full" />
              <Skeleton className="mx-auto h-4 w-3/5" />
            </div>
          }
        >
          <AuthForm configured={getPublicEnv() !== null} />
        </Suspense>
      </div>
    </main>
  );
}
