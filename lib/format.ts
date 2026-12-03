import { CITIES, EDITION_THEMES, product, type City, type EditionTheme } from "@/config/product";
import { t } from "@/lib/i18n";

export function cityLabel(city: City): string {
  return t(`cities.${city}`);
}

export function isCity(value: string): value is City {
  return (CITIES as readonly string[]).includes(value);
}

/** "No. 01 · The Romantic" */
export function editionIssueLabel(issueNumber: number, theme: EditionTheme): string {
  return t("edition.issue", {
    number: String(issueNumber).padStart(2, "0"),
    theme: t(`editionThemes.${theme}`),
  });
}

/** Deterministic theme for an issue number so the same issue always has the same persona. */
export function editionThemeFor(issueNumber: number): EditionTheme {
  const index = ((issueNumber - 1) % EDITION_THEMES.length + EDITION_THEMES.length) % EDITION_THEMES.length;
  return EDITION_THEMES[index] ?? "romantic";
}

/** "7 pm" style label for the edition drop time, from config. */
export function dropTimeLabel(): string {
  const [h = "19", m = "00"] = product.edition.dropTime.split(":");
  const date = new Date(Date.UTC(2000, 0, 1, Number(h), Number(m)));
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: m === "00" ? undefined : "2-digit",
    hour12: true,
    timeZone: "UTC",
  }).format(date);
}
