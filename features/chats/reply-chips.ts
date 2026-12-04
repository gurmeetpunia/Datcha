import { product } from "@/config/product";
import { cityLabel } from "@/lib/format";
import { t } from "@/lib/i18n";
import type { PublicProfile } from "@/types/domain";

const MAX_ANSWER = 48;

function clip(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= MAX_ANSWER ? clean : `${clean.slice(0, MAX_ANSWER - 1).trimEnd()}…`;
}

/**
 * Suggested opening lines, built from both profiles: an interest you share first, then their
 * prompt answers, then their city as a fallback. Derived on render, never stored (DECISIONS 027).
 */
export function replyChipsFor(other: PublicProfile, myInterests: string[]): string[] {
  const mine = new Set(myInterests.map((i) => i.toLowerCase()));
  const chips: string[] = [];

  const shared = other.interests.find((i) => mine.has(i.toLowerCase()));
  if (shared) chips.push(t("chat.chips.sharedInterest", { interest: shared.toLowerCase() }));

  for (const prompt of other.prompts) {
    chips.push(t("chat.chips.aboutAnswer", { answer: clip(prompt.answer) }));
  }

  chips.push(t("chat.chips.aboutCity", { city: cityLabel(other.city) }));
  return [...new Set(chips)].slice(0, product.chat.replyChipCount);
}
