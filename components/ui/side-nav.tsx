"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wordmark } from "@/components/brand/wordmark";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { isActive, primaryNav, secondaryNav, type NavItem } from "@/components/ui/nav-items";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function NavLink({ item, pathname, badge }: { item: NavItem; pathname: string; badge: number }) {
  const active = isActive(pathname, item.href);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-12 items-center gap-3 rounded-full px-4 text-[15px] font-medium transition-colors duration-200 outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
        active
          ? "bg-burgundy text-cream dark:bg-peach dark:text-night"
          : "text-foreground hover:bg-muted",
      )}
    >
      <Icon className="size-5" aria-hidden />
      <span className="flex-1">{t(item.labelKey)}</span>
      {badge > 0 ? (
        <span
          className={cn(
            "grid min-w-6 place-items-center rounded-full px-1.5 text-xs font-semibold",
            active ? "bg-cream text-burgundy dark:bg-night dark:text-peach" : "bg-primary text-primary-foreground",
          )}
        >
          {badge}
        </span>
      ) : null}
    </Link>
  );
}

/** The rail itself; `pathname` picks the active item ("" for none). */
function SideNavView({
  pathname,
  badges = {},
  className,
}: {
  pathname: string;
  badges?: Partial<Record<string, number>>;
  className?: string;
}) {
  return (
    <nav
      aria-label={t("nav.main")}
      className={cn(
        "sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 border-r border-champagne px-4 py-6 lg:flex dark:border-border",
        className,
      )}
    >
      <Link
        href="/discover"
        aria-label={t("nav.home")}
        className="rounded-xl px-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        <Wordmark />
      </Link>
      <ul className="flex flex-col gap-1">
        {primaryNav.map((item) => (
          <li key={item.href}>
            <NavLink item={item} pathname={pathname} badge={badges[item.href] ?? 0} />
          </li>
        ))}
      </ul>
      <ul className="mt-auto flex flex-col gap-1">
        {secondaryNav.map((item) => (
          <li key={item.href}>
            <NavLink item={item} pathname={pathname} badge={0} />
          </li>
        ))}
        <li className="px-1">
          <ThemeToggle />
        </li>
      </ul>
    </nav>
  );
}

function LiveSideNav(props: { badges?: Partial<Record<string, number>>; className?: string }) {
  return <SideNavView pathname={usePathname()} {...props} />;
}

/**
 * Desktop navigation rail (≥1024px).
 * The current path is request data, so the live nav renders inside Suspense; until it
 * resolves (or on routes prerendered without params) the same nav shows with no active item.
 */
function SideNav(props: { badges?: Partial<Record<string, number>>; className?: string }) {
  return (
    <Suspense fallback={<SideNavView pathname="" {...props} />}>
      <LiveSideNav {...props} />
    </Suspense>
  );
}

export { SideNav };
