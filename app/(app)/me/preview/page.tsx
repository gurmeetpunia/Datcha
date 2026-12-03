import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { EditionCard } from "@/components/ui/edition-card";
import { Skeleton } from "@/components/ui/skeleton";
import { getMyProfile, toPublicProfile } from "@/features/profile/queries";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("profile.previewTitle") };

/** Read-only: exactly what lands in someone else's edition. */
export default function MePreviewPage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-5 py-8 lg:py-12">
      <Link href="/me" className={buttonVariants({ variant: "ghost", size: "sm", className: "self-start" })}>
        <ArrowLeft aria-hidden />
        {t("profile.backToEdit")}
      </Link>
      <header>
        <h1 className="font-display text-4xl font-semibold text-strong">{t("profile.previewTitle")}</h1>
        <p className="mt-1 text-muted-foreground">{t("profile.previewNote")}</p>
      </header>
      <Suspense fallback={<Skeleton className="aspect-[4/5] w-full rounded-[var(--radius-card)]" />}>
        <Preview />
      </Suspense>
    </div>
  );
}

async function Preview() {
  const profile = toPublicProfile(await getMyProfile());
  return profile ? <EditionCard profile={profile} /> : <p className="text-destructive">{t("profile.incomplete")}</p>;
}
