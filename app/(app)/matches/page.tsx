import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { HeartHandshake } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { getMatches } from "@/features/matches/queries";
import { cityLabel } from "@/lib/format";
import { t } from "@/lib/i18n";
import { shouldSkipOptimization } from "@/lib/images";

export const metadata: Metadata = { title: t("pages.matches.title") };

export default function MatchesPage() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-5 lg:py-12">
      <h1 className="font-display text-5xl font-semibold text-strong">{t("pages.matches.title")}</h1>
      <Suspense fallback={<MatchesSkeleton />}>
        <Matches />
      </Suspense>
    </div>
  );
}

async function Matches() {
  const matches = await getMatches();
  if (matches.length === 0) {
    return <EmptyState icon={HeartHandshake} title={t("empty.matchesTitle")} body={t("empty.matchesBody")} />;
  }
  return (
    <>
      <p className="text-muted-foreground">
        {matches.length === 1 ? t("matches.countOne") : t("matches.count", { count: matches.length })}
      </p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {matches.map(({ matchId, profile, isNew }) => {
          const photo = profile.photos[0];
          return (
            <li key={matchId}>
              <Link
                href={`/chats/${matchId}`}
                className="group relative block aspect-[3/4] overflow-hidden rounded-[var(--radius-card)] bg-champagne/50 shadow-warm-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {photo ? (
                  <Image
                    src={photo.src}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 220px, (min-width: 640px) 30vw, 45vw"
                    unoptimized={shouldSkipOptimization(photo.src)}
                    className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                  />
                ) : null}
                {isNew ? (
                  <span className="absolute top-3 left-3 rounded-full bg-terracotta-700 px-3 py-1 text-xs font-semibold text-cream">
                    {t("matches.new")}
                  </span>
                ) : null}
                <span className="absolute inset-x-0 bottom-0 bg-espresso/75 px-3 py-2 text-cream">
                  <span className="block font-display text-2xl leading-tight font-semibold">
                    {profile.firstName} <span className="font-medium text-cream/85">{profile.age}</span>
                  </span>
                  <span className="block text-sm text-cream/85">{cityLabel(profile.city)}</span>
                  {/* The visible text stays the start of the link name (WCAG 2.5.3); this says where it goes. */}
                  <span className="sr-only">{t("matches.openChat", { name: profile.firstName })}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function MatchesSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" role="status" aria-label={t("shell.loading")}>
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="aspect-[3/4] w-full rounded-[var(--radius-card)]" />
      ))}
    </div>
  );
}
