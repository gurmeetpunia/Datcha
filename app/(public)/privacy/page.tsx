import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { product } from "@/config/product";
import { t, type MessageKey } from "@/lib/i18n";

export const metadata: Metadata = {
  title: t("pages.privacy.title"),
  description: t("privacy.intro"),
  alternates: { canonical: "/privacy" },
};

const SECTIONS = ["collect", "use", "visibility", "providers", "retention", "choices", "age", "contact", "changes"] as const;

/** Paragraphs split on blank lines; a block whose lines all start with "- " is a list. */
function Prose({ text }: { text: string }) {
  return text.split("\n\n").map((block, i) => {
    const lines = block.split("\n");
    if (lines.every((line) => line.startsWith("- "))) {
      return (
        <ul key={i} className="flex list-disc flex-col gap-2 pl-5 marker:text-terracotta">
          {lines.map((line) => (
            <li key={line}>{line.slice(2)}</li>
          ))}
        </ul>
      );
    }
    return <p key={i}>{block}</p>;
  });
}

export default function PrivacyPage() {
  const email = product.legal.privacyContactEmail;
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-5 py-5">
        <Link href="/" aria-label={t("nav.home")} className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
          <Wordmark className="text-3xl" />
        </Link>
        <ThemeToggle />
      </header>

      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-5 pt-6 pb-16">
        <h1 className="font-display text-5xl font-semibold text-strong">{t("pages.privacy.title")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("privacy.updated", { date: t("privacy.updatedDate") })}</p>
        <p className="mt-6 text-lg leading-relaxed">{t("privacy.intro")}</p>

        <div className="mt-10 flex flex-col gap-10">
          {SECTIONS.map((id) => {
            const body =
              id === "contact" && email
                ? t("privacy.sections.contact.bodyWithEmail", { email })
                : t(`privacy.sections.${id}.body` as MessageKey);
            return (
              <section key={id} aria-labelledby={`privacy-${id}`} className="flex flex-col gap-3 leading-relaxed">
                <h2 id={`privacy-${id}`} className="font-display text-3xl font-semibold text-strong">
                  {t(`privacy.sections.${id}.title` as MessageKey)}
                </h2>
                <Prose text={body} />
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
