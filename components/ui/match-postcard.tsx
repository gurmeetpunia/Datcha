import { shouldSkipOptimization } from "@/lib/images";
import Image from "next/image";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ProfilePhoto } from "@/types/domain";

type MatchPostcardProps = {
  a: { name: string; photo: ProfilePhoto };
  b: { name: string; photo: ProfilePhoto };
  /** City label shown as "Greetings from {city}" */
  city: string;
  className?: string;
};

/** The tilted postcard at the heart of the match moment. Both primary photos side by side. */
function MatchPostcard({ a, b, city, className }: MatchPostcardProps) {
  return (
    <figure
      aria-label={t("match.postcardAlt", { a: a.name, b: b.name })}
      className={cn(
        "relative w-full max-w-sm -rotate-3 rounded-[var(--radius-card)] bg-cream p-3 text-espresso shadow-[0_20px_50px_rgba(33,28,26,0.35)]",
        className,
      )}
    >
      <div className="grid grid-cols-2 gap-2">
        {[a, b].map((person) => (
          <div key={person.name} className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-champagne">
            <Image
              src={person.photo.src}
              alt={person.photo.alt}
              fill
              sizes="200px"
              unoptimized={shouldSkipOptimization(person.photo.src)}
              className="object-cover"
            />
          </div>
        ))}
      </div>
      <figcaption className="flex items-end justify-between gap-3 px-1 pt-3 pb-1">
        <span className="font-display text-2xl leading-tight font-semibold text-burgundy italic">
          {t("match.greetings", { city })}
        </span>
        <span
          aria-hidden
          className="grid size-12 shrink-0 rotate-6 place-items-center rounded-md border-2 border-dashed border-terracotta font-display text-lg font-bold text-terracotta"
        >
          {t("brand.name").charAt(0)}
        </span>
      </figcaption>
    </figure>
  );
}

export { MatchPostcard };
