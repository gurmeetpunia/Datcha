import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { ReportQueue } from "@/features/safety/components/report-queue";
import { getAdminReports, getIsAdmin, type ReportStatus } from "@/features/safety/queries";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: t("pages.admin.title"), robots: { index: false } };

const STATUSES: ReportStatus[] = ["open", "actioned", "dismissed"];

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-5 lg:py-12">
      <header>
        <h1 className="font-display text-5xl font-semibold text-strong">{t("pages.admin.title")}</h1>
        <p className="mt-1 text-muted-foreground">{t("admin.subtitle")}</p>
      </header>
      <Suspense fallback={<QueueSkeleton />}>
        <Queue searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Queue({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  // Not an admin: this page doesn't exist for you. (admin_reports() refuses you anyway.)
  if (!(await getIsAdmin())) notFound();
  const raw = (await searchParams).status;
  const status = STATUSES.find((s) => s === raw) ?? "open";
  const reports = await getAdminReports(status);

  return (
    <>
      <nav aria-label={t("admin.filterLabel")} className="flex gap-2">
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={s === "open" ? "/admin" : `/admin?status=${s}`}
            aria-current={s === status ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
              s === status ? "border-transparent bg-primary text-primary-foreground" : "border-champagne hover:bg-muted dark:border-border",
            )}
          >
            {t(`admin.${s}`)}
          </Link>
        ))}
      </nav>
      <ReportQueue key={status} reports={reports} editable={status === "open"} />
    </>
  );
}

function QueueSkeleton() {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label={t("shell.loading")}>
      {[0, 1].map((i) => (
        <Skeleton key={i} className="h-48 w-full rounded-[var(--radius-card)]" />
      ))}
    </div>
  );
}
