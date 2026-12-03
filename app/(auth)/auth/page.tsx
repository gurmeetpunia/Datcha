import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("auth.title"), robots: { index: false } };

/** Placeholder until Phase 2 wires Supabase Auth (email OTP + Google). */
export default function AuthPage() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-8 px-5 py-10">
      <Link href="/" aria-label={t("nav.home")} className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
        <Wordmark className="text-5xl" />
      </Link>
      <EmptyState
        icon={KeyRound}
        title={t("auth.title")}
        body={t("auth.comingSoon")}
        action={
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            {t("shell.backHome")}
          </Link>
        }
      />
    </main>
  );
}
