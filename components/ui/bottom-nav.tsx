"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActive, primaryNav } from "@/components/ui/nav-items";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Mobile tab bar (below 1024px). Badges are passed in by the shell. */
function BottomNav({ badges = {}, className }: { badges?: Partial<Record<string, number>>; className?: string }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label={t("nav.main")}
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t border-champagne bg-cream/95 pb-[env(safe-area-inset-bottom)] backdrop-blur supports-[backdrop-filter]:bg-cream/85 lg:hidden dark:border-border dark:bg-night-surface/95",
        className,
      )}
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-around px-1">
        {primaryNav.map(({ href, labelKey, icon: Icon }) => {
          const active = isActive(pathname, href);
          const badge = badges[href] ?? 0;
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium transition-colors duration-200 outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                  active ? "text-strong" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className="relative">
                  <Icon className={cn("size-6", active && "fill-current/15")} aria-hidden strokeWidth={active ? 2.25 : 1.75} />
                  {badge > 0 ? (
                    <span className="absolute -top-1 -right-2 grid min-w-4.5 place-items-center rounded-full bg-primary px-1 text-[10px] leading-4.5 font-semibold text-primary-foreground">
                      {badge}
                    </span>
                  ) : null}
                </span>
                {t(labelKey)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export { BottomNav };
