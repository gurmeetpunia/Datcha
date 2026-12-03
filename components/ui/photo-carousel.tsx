"use client";

import { shouldSkipOptimization } from "@/lib/images";
import * as React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { LikeTarget } from "@/components/ui/like-target";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ProfilePhoto } from "@/types/domain";

type PhotoCarouselProps = {
  photos: ProfilePhoto[];
  /** Used in accessible labels, e.g. "Photo 2 of 5 of Aarav" */
  name: string;
  /** When set, each photo gets a "like this" target. */
  onLikePhoto?: (photo: ProfilePhoto) => void;
  /** Mark the first image as LCP-priority (the top of the discover card). */
  priority?: boolean;
  className?: string;
  aspect?: "portrait" | "square";
};

/**
 * Scroll-snap carousel: swipeable on touch, arrow buttons and ←/→ keys for
 * everyone else. No JS animation, so it is cheap on low-end phones.
 */
function PhotoCarousel({
  photos,
  name,
  onLikePhoto,
  priority = false,
  className,
  aspect = "portrait",
}: PhotoCarouselProps) {
  const trackRef = React.useRef<HTMLDivElement>(null);
  const [active, setActive] = React.useState(0);
  const total = photos.length;

  const goTo = React.useCallback((index: number) => {
    const track = trackRef.current;
    if (!track) return;
    const clamped = Math.max(0, Math.min(index, track.children.length - 1));
    const slide = track.children[clamped] as HTMLElement | undefined;
    if (!slide) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({ left: slide.offsetLeft, behavior: reduce ? "auto" : "smooth" });
  }, []);

  const onScroll = React.useCallback(() => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    setActive(Math.round(track.scrollLeft / track.clientWidth));
  }, []);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(active + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(active - 1);
    }
  };

  if (total === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={name}
      onKeyDown={onKeyDown}
      className={cn("group relative overflow-hidden rounded-[var(--radius-card)] bg-champagne/40", className)}
    >
      <div
        ref={trackRef}
        onScroll={onScroll}
        className={cn(
          "scrollbar-none flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain",
          aspect === "portrait" ? "aspect-[4/5]" : "aspect-square",
        )}
      >
        {photos.map((photo, index) => (
          <div
            key={photo.id}
            role="group"
            aria-roledescription="slide"
            aria-label={t("edition.photoOf", { index: index + 1, total, name })}
            className="relative h-full w-full shrink-0 snap-start"
          >
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              sizes="(min-width: 1024px) 520px, 100vw"
              priority={priority && index === 0}
              unoptimized={shouldSkipOptimization(photo.src)}
              className="object-cover"
              draggable={false}
            />
            {onLikePhoto ? (
              <LikeTarget
                label={t("edition.likeThisPhoto", { name })}
                onLike={() => onLikePhoto(photo)}
                className="absolute right-4 bottom-4"
              />
            ) : null}
          </div>
        ))}
      </div>

      {total > 1 ? (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center gap-1.5" aria-hidden>
            {photos.map((photo, index) => (
              <span
                key={photo.id}
                className={cn(
                  "h-1 rounded-full transition-all duration-200",
                  index === active ? "w-6 bg-cream" : "w-3 bg-cream/55",
                )}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => goTo(active - 1)}
            disabled={active === 0}
            aria-label={t("actions.previous")}
            className="absolute top-1/2 left-2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-cream/85 text-espresso shadow-warm-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-0"
          >
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => goTo(active + 1)}
            disabled={active === total - 1}
            aria-label={t("actions.next")}
            className="absolute top-1/2 right-2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-cream/85 text-espresso shadow-warm-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-0"
          >
            <ChevronRight className="size-5" aria-hidden />
          </button>
        </>
      ) : null}
      <p className="sr-only" aria-live="polite">
        {t("edition.photoOf", { index: active + 1, total, name })}
      </p>
    </section>
  );
}

export { PhotoCarousel };
