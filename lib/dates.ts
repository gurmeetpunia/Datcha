import { product } from "@/config/product";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Today's date (YYYY-MM-DD) in the product time zone (IST). */
export function todayInProductZone(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: product.edition.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** Whole years between birthDate and today (both YYYY-MM-DD). */
export function ageOn(birthDate: string, today: string): number {
  const [by, bm, bd] = birthDate.split("-").map(Number) as [number, number, number];
  const [ty, tm, td] = today.split("-").map(Number) as [number, number, number];
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age -= 1;
  return age;
}

export function ageFromBirthDate(birthDate: string, now: Date = new Date()): number {
  return ageOn(birthDate, todayInProductZone(now));
}

/** Minutes after midnight of the edition drop time (19:00 → 1140), from config. */
function dropMinutes(): number {
  const [h = "19", m = "00"] = product.edition.dropTime.split(":");
  return Number(h) * 60 + Number(m);
}

/**
 * The edition day a moment belongs to (YYYY-MM-DD). Editions drop at 19:00 IST, so 18:59 on the
 * 5th still belongs to the 4th. Mirrors private.edition_date() in Postgres. (IST has no DST.)
 */
export function editionDate(now: Date = new Date()): string {
  return todayInProductZone(new Date(now.getTime() - dropMinutes() * 60_000));
}

/** When an edition day starts, as an ISO timestamp (the drop time in IST on that date). */
export function editionStartsAt(date: string): string {
  return `${date}T${product.edition.dropTime}:00+05:30`;
}
