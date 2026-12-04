import type { Metadata } from "next";
import { Suspense } from "react";
import { Mail } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { getViewer } from "@/features/discover/queries";
import { LikesList } from "@/features/likes/components/likes-list";
import { getReceivedLikes } from "@/features/likes/queries";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("pages.likes.title") };

export default function LikesPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-5 lg:py-12">
      <header>
        <h1 className="font-display text-5xl font-semibold text-strong">{t("pages.likes.title")}</h1>
        <p className="mt-1 text-muted-foreground">{t("pages.likes.subtitle")}</p>
      </header>
      <Suspense fallback={<LikesSkeleton />}>
        <Likes />
      </Suspense>
    </div>
  );
}

async function Likes() {
  const [likes, viewer] = await Promise.all([getReceivedLikes(), getViewer()]);
  if (likes.length === 0) {
    return <EmptyState icon={Mail} title={t("empty.likesTitle")} body={t("empty.likesBody")} />;
  }
  return <LikesList likes={likes} viewer={viewer} />;
}

function LikesSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2" role="status" aria-label={t("shell.loading")}>
      {[0, 1].map((i) => (
        <div key={i} className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-champagne p-3 dark:border-border">
          <div className="flex items-center gap-3">
            <Skeleton className="size-16 rounded-2xl" />
            <Skeleton className="h-6 w-32" />
          </div>
          <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
          <Skeleton className="h-12 w-full rounded-full" />
        </div>
      ))}
    </div>
  );
}
