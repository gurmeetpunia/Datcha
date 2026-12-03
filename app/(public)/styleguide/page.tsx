import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { t } from "@/lib/i18n";
import { StyleguideDemos } from "./demos";

export const metadata: Metadata = {
  title: t("styleguide.title"),
  robots: { index: false, follow: false },
};

const palette = [
  { name: "ivory", hex: "#F8F4ED", role: "background", className: "bg-ivory text-espresso" },
  { name: "cream", hex: "#FFFDF9", role: "cards", className: "bg-cream text-espresso" },
  { name: "terracotta", hex: "#C76E52", role: "primary (icons, large text)", className: "bg-terracotta text-espresso" },
  { name: "terracotta-700", hex: "#A85A41", role: "primary fill + text (AA)", className: "bg-terracotta-700 text-cream" },
  { name: "burgundy", hex: "#642D3A", role: "strong accent / text", className: "bg-burgundy text-cream" },
  { name: "olive", hex: "#69745A", role: "secondary", className: "bg-olive text-cream" },
  { name: "peach", hex: "#F0C7AE", role: "soft accent", className: "bg-peach text-espresso" },
  { name: "champagne", hex: "#E6D4B8", role: "chips, borders", className: "bg-champagne text-espresso" },
  { name: "espresso", hex: "#352720", role: "body text", className: "bg-espresso text-ivory" },
] as const;

const darkSurfaces = [
  { name: "night", hex: "#211C1A", role: "background", className: "bg-night text-ivory" },
  { name: "night-surface", hex: "#291D22", role: "surface", className: "bg-night-surface text-ivory" },
  { name: "night-raised", hex: "#302B28", role: "raised", className: "bg-night-raised text-ivory" },
] as const;

function Swatch({ name, hex, role, className }: { name: string; hex: string; role: string; className: string }) {
  return (
    <li className="overflow-hidden rounded-[var(--radius-card)] border border-champagne shadow-warm-sm dark:border-border">
      <div className={`flex h-24 items-end p-3 font-display text-2xl font-semibold ${className}`}>Aa</div>
      <div className="bg-card p-3 text-sm">
        <p className="font-semibold">{name}</p>
        <p className="font-mono text-xs text-muted-foreground">{hex}</p>
        <p className="text-xs text-muted-foreground">{role}</p>
      </div>
    </li>
  );
}

export default function StyleguidePage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 lg:px-10">
      <header className="flex items-center justify-between gap-4">
        <Link href="/" aria-label={t("nav.home")} className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
          <Wordmark />
        </Link>
        <ThemeToggle />
      </header>

      <main id="main" className="pt-10">
        <h1 className="font-display text-5xl font-semibold text-strong lg:text-6xl">{t("styleguide.title")}</h1>
        <p className="mt-3 max-w-xl text-lg text-muted-foreground">{t("styleguide.intro")}</p>
        <p className="mt-2 text-sm text-muted-foreground">{t("styleguide.sampleLabel")}</p>

        <section aria-labelledby="colours-title" className="border-t border-champagne py-10 mt-10 dark:border-border">
          <h2 id="colours-title" className="mb-6 font-display text-3xl font-semibold text-strong">
            {t("styleguide.colours")}
          </h2>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {palette.map((swatch) => (
              <Swatch key={swatch.name} {...swatch} />
            ))}
          </ul>
          <h3 className="mt-8 mb-4 text-sm font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            {t("styleguide.darkSurfaces")}
          </h3>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {darkSurfaces.map((swatch) => (
              <Swatch key={swatch.name} {...swatch} />
            ))}
          </ul>
        </section>

        <section aria-labelledby="type-title" className="border-t border-champagne py-10 dark:border-border">
          <h2 id="type-title" className="mb-6 font-display text-3xl font-semibold text-strong">
            {t("styleguide.type")}
          </h2>
          <div className="flex flex-col gap-5">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">Cormorant Garamond</p>
              <p className="font-display text-6xl font-semibold text-strong">{t("styleguide.displaySample")}</p>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">DM Sans</p>
              <p className="text-lg">{t("styleguide.uiSample")}</p>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">Caveat</p>
              <p className="font-hand text-3xl text-terracotta-700 dark:text-terracotta-300">{t("styleguide.handSample")}</p>
            </div>
          </div>
        </section>

        <StyleguideDemos />

        <section aria-labelledby="nav-title" className="border-t border-champagne py-10 dark:border-border">
          <h2 id="nav-title" className="mb-3 font-display text-3xl font-semibold text-strong">
            {t("styleguide.navigation")}
          </h2>
          <p className="max-w-xl text-muted-foreground">{t("styleguide.navigationNote")}</p>
          <Link href="/discover" className="mt-4 inline-block font-medium text-strong underline underline-offset-4">
            {t("nav.discover")} →
          </Link>
        </section>
      </main>
    </div>
  );
}
