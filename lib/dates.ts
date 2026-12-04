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

const zone = product.edition.timeZone;

/** "9:41 pm" in the product time zone. */
export function chatTime(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: zone })
    .format(new Date(iso))
    .toLowerCase();
}

/** The calendar day (YYYY-MM-DD, IST) a message belongs to, for day separators. */
export function chatDay(iso: string): string {
  return todayInProductZone(new Date(iso));
}

/** Days between two YYYY-MM-DD dates (b - a). */
function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** "Today", "Yesterday", "Tue, 3 Dec" or "3 Dec 2025" for a day separator. */
export function chatDayLabel(day: string, labels: { today: string; yesterday: string }, now: Date = new Date()): string {
  const diff = daysBetween(day, todayInProductZone(now));
  if (diff === 0) return labels.today;
  if (diff === 1) return labels.yesterday;
  const date = new Date(`${day}T12:00:00Z`);
  const sameYear = day.slice(0, 4) === todayInProductZone(now).slice(0, 4);
  return new Intl.DateTimeFormat("en-IN", {
    weekday: diff < 7 ? "short" : undefined,
    day: "numeric",
    month: "short",
    year: sameYear ? undefined : "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** Chat list time: "9:41 pm" today, "Tue" this week, otherwise "3 Dec". */
export function conversationTime(iso: string, now: Date = new Date()): string {
  const diff = daysBetween(chatDay(iso), todayInProductZone(now));
  if (diff === 0) return chatTime(iso);
  return new Intl.DateTimeFormat("en-IN", {
    ...(diff < 7 ? { weekday: "short" as const } : { day: "numeric" as const, month: "short" as const }),
    timeZone: zone,
  }).format(new Date(iso));
}
