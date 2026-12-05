import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Download, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { signOut } from "@/features/auth/actions";
import { BlockedList } from "@/features/safety/components/blocked-list";
import { DeleteAccount } from "@/features/safety/components/delete-account";
import { getBlocked, getIsAdmin } from "@/features/safety/queries";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("pages.settings.title") };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-champagne bg-card p-5 dark:border-border">
      <h2 className="font-display text-3xl font-semibold text-strong">{title}</h2>
      {children}
    </section>
  );
}

export default function SettingsPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8 sm:px-5 lg:py-12">
      <h1 className="font-display text-5xl font-semibold text-strong">{t("pages.settings.title")}</h1>

      <Section title={t("settings.blockedTitle")}>
        <Suspense fallback={<Skeleton className="h-12 w-full" />}>
          <Blocked />
        </Suspense>
      </Section>

      <Section title={t("settings.dataTitle")}>
        <p className="text-muted-foreground">{t("settings.dataBody")}</p>
        <div>
          {/* A plain link: the route answers with a file download. */}
          <Button asChild variant="outline">
            <a href="/settings/export" download>
              <Download aria-hidden />
              {t("settings.download")}
            </a>
          </Button>
        </div>
      </Section>

      <Section title={t("settings.accountTitle")}>
        <div className="flex flex-wrap gap-3">
          <form action={signOut}>
            <Button type="submit" variant="outline">
              {t("settings.signOut")}
            </Button>
          </form>
          <Suspense fallback={null}>
            <AdminLink />
          </Suspense>
        </div>
      </Section>

      <Section title={t("settings.deleteTitle")}>
        <p className="text-muted-foreground">{t("settings.deleteBody")}</p>
        <div>
          <DeleteAccount />
        </div>
      </Section>
    </div>
  );
}

async function Blocked() {
  const people = await getBlocked();
  return <BlockedList people={people} />;
}

async function AdminLink() {
  if (!(await getIsAdmin())) return null;
  return (
    <Button asChild variant="ghost">
      <Link href="/admin">
        <ShieldCheck aria-hidden />
        {t("settings.adminLink")}
      </Link>
    </Button>
  );
}
