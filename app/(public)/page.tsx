import Link from "next/link";
import { Mail, MessageCircleHeart, Newspaper } from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { PollBubble } from "@/components/ui/poll-bubble";
import { product } from "@/config/product";
import { dropTimeLabel, editionIssueLabel, editionThemeFor } from "@/lib/format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function Idea({
  icon: Icon,
  title,
  body,
  children,
}: {
  icon: typeof Mail;
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex flex-col gap-5 rounded-[var(--radius-card)] border border-champagne bg-card p-6 shadow-warm dark:border-border">
      <span className="grid size-12 place-items-center rounded-full bg-peach/60 text-burgundy dark:bg-night-raised dark:text-peach">
        <Icon className="size-6" aria-hidden />
      </span>
      <h3 className="font-display text-3xl font-semibold text-strong">{title}</h3>
      <p className="text-[15px] leading-relaxed text-muted-foreground">{body}</p>
      <div className="mt-auto" aria-hidden>
        {children}
      </div>
    </li>
  );
}

export default function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t("nav.skipToContent")}
      </a>
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5 lg:px-10">
        <Link href="/" aria-label={t("nav.home")} className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
          <Wordmark />
        </Link>
        <nav className="flex items-center gap-1">
          <ThemeToggle />
          <Link href="/auth" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            {t("landing.login")}
          </Link>
        </nav>
      </header>

      <main id="main" className="flex-1">
        <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pt-8 pb-20 lg:grid-cols-[1.15fr_1fr] lg:px-10 lg:pt-16">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-terracotta-700 uppercase dark:text-terracotta-300">
              {t("landing.kicker")}
            </p>
            <h1 className="mt-4 font-display text-6xl leading-[0.95] font-semibold text-strong sm:text-7xl lg:text-8xl">
              {t("brand.tagline")}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-foreground/90">{t("landing.heroBody")}</p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link href="/auth" className={buttonVariants({ size: "lg" })}>
                {t("landing.join")}
              </Link>
              <span className="-rotate-2 font-hand text-2xl text-terracotta-700 dark:text-terracotta-300">
                {t("landing.heroNote")}
              </span>
            </div>
            <p className="mt-6 text-sm text-muted-foreground">{t("brand.ageNotice")}</p>
          </div>

          {/* Editorial cover: a static illustration of an issue, built from tokens (no stock photos). */}
          <div aria-hidden className="relative mx-auto w-full max-w-sm">
            <div className="absolute inset-0 translate-x-4 translate-y-4 rotate-3 rounded-[var(--radius-card)] bg-peach dark:bg-night-raised" />
            <div className="relative flex aspect-[4/5] flex-col justify-between rounded-[var(--radius-card)] bg-burgundy p-7 text-cream shadow-warm">
              <div className="flex items-baseline justify-between">
                <span className="font-display text-4xl font-semibold italic">{t("brand.name")}</span>
                <span className="text-xs tracking-[0.18em] uppercase opacity-80">
                  {editionIssueLabel(1, editionThemeFor(1))}
                </span>
              </div>
              <div>
                <p className="font-display text-5xl leading-none font-semibold">
                  {product.edition.size}
                  <span className="ml-2 text-2xl italic">{t("landing.coverCount")}</span>
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Chip className="border-cream/30 bg-cream/10 text-cream">{t("intentions.long_term")}</Chip>
                  <Chip className="border-cream/30 bg-cream/10 text-cream">{t("cities.mumbai")}</Chip>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="ideas-title" className="bg-cream py-20 dark:bg-night-surface">
          <div className="mx-auto w-full max-w-6xl px-5 lg:px-10">
            <h2 id="ideas-title" className="max-w-2xl font-display text-5xl leading-tight font-semibold text-strong">
              {t("landing.ideasTitle")}
            </h2>
            <ul className="mt-12 grid gap-6 lg:grid-cols-3">
              <Idea
                icon={Newspaper}
                title={t("landing.editionsTitle")}
                body={t("landing.editionsBody", { size: product.edition.size, dropTime: dropTimeLabel() })}
              >
                <div className="rounded-2xl border border-champagne bg-ivory p-4 text-center dark:border-border dark:bg-night-raised">
                  <p className="font-display text-2xl font-semibold text-strong">{t("edition.doneTitle")}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t("edition.doneBody", { dropTime: dropTimeLabel() })}
                  </p>
                </div>
              </Idea>
              <Idea
                icon={Mail}
                title={t("landing.postcardsTitle")}
                body={t("landing.postcardsBody", { noteMax: product.postcard.noteMaxLength })}
              >
                <div className="-rotate-2 rounded-2xl border border-champagne bg-ivory p-4 dark:border-border dark:bg-night-raised">
                  <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                    {t("likes.likedYourPrompt")}
                  </p>
                  <p className="mt-2 font-hand text-2xl text-burgundy dark:text-peach">{t("styleguide.handSample")}</p>
                </div>
              </Idea>
              <Idea icon={MessageCircleHeart} title={t("landing.chatsTitle")} body={t("landing.chatsBody")}>
                <PollBubble
                  question={t("landing.pollQuestion")}
                  options={[
                    { id: "chai", label: t("landing.pollChai"), votes: 0 },
                    { id: "espresso", label: t("landing.pollEspresso"), votes: 0 },
                  ]}
                />
              </Idea>
            </ul>
          </div>
        </section>

        <section className="mx-auto w-full max-w-3xl px-5 py-24 text-center">
          <h2 className="font-display text-5xl leading-tight font-semibold text-strong">{t("landing.closingTitle")}</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">{t("landing.closingBody")}</p>
          <Link href="/auth" className={cn(buttonVariants({ size: "lg" }), "mt-8")}>
            {t("landing.join")}
          </Link>
        </section>
      </main>

      <footer className="border-t border-champagne dark:border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-muted-foreground lg:px-10">
          <span>{t("landing.footerCopyright")}</span>
          <span className="flex gap-5">
            <Link href="/privacy" className="underline-offset-4 hover:underline">
              {t("landing.footerPrivacy")}
            </Link>
            <Link href="/styleguide" className="underline-offset-4 hover:underline">
              {t("landing.footerStyleguide")}
            </Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
