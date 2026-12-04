import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { EditionDeck } from "@/features/discover/components/edition-deck";
import { getEdition, getViewer } from "@/features/discover/queries";
import { dropTimeLabel } from "@/lib/format";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("pages.discover.title") };

export default function DiscoverPage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-8 sm:px-5 lg:py-12">
      <h1 className="font-display text-5xl font-semibold text-strong">{t("pages.discover.title")}</h1>
      <Suspense fallback={<EditionSkeleton />}>
        <Edition />
      </Suspense>
    </div>
  );
}

async function Edition() {
  const [edition, viewer] = await Promise.all([getEdition(), getViewer()]);

  if (edition.state === "none") {
    return (
      <EmptyState
        icon={SlidersHorizontal}
        title={t("edition.noneTitle")}
        body={t("edition.noneBody", { dropTime: dropTimeLabel() })}
        action={
          <Link href="/me" className={buttonVariants({ variant: "outline" })}>
            {t("edition.editPreferences")}
          </Link>
        }
      />
    );
  }

  return (
    <EditionDeck
      // A new list from the server (after an undo, or a new day) starts a fresh deck.
      key={edition.profiles.map((p) => p.id).join(",")}
      profiles={edition.profiles}
      total={edition.total}
      issueLabel={edition.issueLabel}
      undoLeft={edition.undoLeft}
      hasPassToday={edition.hasPassToday}
      viewer={viewer}
      dropTime={dropTimeLabel()}
    />
  );
}

function EditionSkeleton() {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label={t("shell.loading")}>
      <Skeleton className="h-5 w-24" />
      <Skeleton className="aspect-[4/5] w-full rounded-[var(--radius-card)]" />
      <Skeleton className="h-12 w-2/3" />
      <div className="flex gap-2">
        <Skeleton className="h-9 w-24 rounded-full" />
        <Skeleton className="h-9 w-20 rounded-full" />
        <Skeleton className="h-9 w-28 rounded-full" />
      </div>
    </div>
  );
}
