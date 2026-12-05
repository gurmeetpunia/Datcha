"use client";

import * as React from "react";
import Image from "next/image";
import { Heart, Mail, Star } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { EditionCard } from "@/components/ui/edition-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { swipe } from "@/features/discover/actions";
import { SafetyMenu } from "@/features/safety/components/safety-menu";
import type { Viewer } from "@/features/discover/queries";
import type { ReceivedLike } from "@/features/likes/queries";
import { MatchOverlay, type MatchMoment } from "@/features/matches/components/match-overlay";
import { cityLabel } from "@/lib/format";
import { t } from "@/lib/i18n";
import { shouldSkipOptimization } from "@/lib/images";
import type { PublicProfile } from "@/types/domain";

/**
 * Postcards waiting for an answer. Liking back is an instant match (the database creates it);
 * passing removes the card. "See profile" opens their full edition card read-only.
 */
export function LikesList({ likes, viewer }: { likes: ReceivedLike[]; viewer: Viewer }) {
  const [items, setItems] = React.useState(likes);
  const [pending, setPending] = React.useState<string | null>(null);
  const [viewing, setViewing] = React.useState<PublicProfile | null>(null);
  const [moment, setMoment] = React.useState<MatchMoment | null>(null);
  const [announcement, setAnnouncement] = React.useState("");

  async function answer(like: ReceivedLike, kind: "like" | "pass") {
    setPending(like.profile.id);
    const result = await swipe({ targetId: like.profile.id, kind, likedItem: null, note: "" });
    setPending(null);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setItems((list) => list.filter((l) => l.profile.id !== like.profile.id));
    if (kind === "pass") {
      setAnnouncement(t("likes.passed", { name: like.profile.firstName }));
    } else if (result.matchId) {
      setMoment({
        matchId: result.matchId,
        other: { name: like.profile.firstName, photo: like.profile.photos[0] ?? null },
        me: viewer,
        city: cityLabel(like.profile.city),
      });
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
      {items.length === 0 ? (
        <EmptyState icon={Mail} title={t("empty.likesTitle")} body={t("empty.likesBody")} />
      ) : (
        <>
          <p className="text-muted-foreground">
            {items.length === 1 ? t("likes.countOne") : t("likes.count", { count: items.length })}
          </p>
          <ul className="grid gap-4 sm:grid-cols-2">
            <AnimatePresence initial={false}>
              {items.map((like) => (
                <motion.li
                  key={like.profile.id}
                  layout
                  exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.2 } }}
                  className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-champagne bg-card p-3 shadow-warm-sm dark:border-border"
                >
                  <LikeCard
                    like={like}
                    busy={pending === like.profile.id}
                    onView={() => setViewing(like.profile)}
                    onLikeBack={() => void answer(like, "like")}
                    onPass={() => void answer(like, "pass")}
                    onBlocked={() => setItems((list) => list.filter((l) => l.profile.id !== like.profile.id))}
                  />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </>
      )}

      <Sheet open={viewing !== null} onOpenChange={(open) => (open ? undefined : setViewing(null))}>
        <SheetContent side="bottom" className="mx-auto max-h-[92dvh] w-full max-w-xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{viewing?.firstName}</SheetTitle>
            <SheetDescription className="sr-only">{t("likes.viewProfile", { name: viewing?.firstName ?? "" })}</SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-6">{viewing ? <EditionCard profile={viewing} /> : null}</div>
        </SheetContent>
      </Sheet>

      <MatchOverlay moment={moment} onClose={() => setMoment(null)} />
    </MotionConfig>
  );
}

function LikeCard({
  like,
  busy,
  onView,
  onLikeBack,
  onPass,
  onBlocked,
}: {
  like: ReceivedLike;
  busy: boolean;
  onView: () => void;
  onLikeBack: () => void;
  onPass: () => void;
  onBlocked: () => void;
}) {
  const { profile, subject, note, kind } = like;
  const photo = profile.photos[0];
  const what = subject?.type === "photo" ? t("likes.likedYourPhoto") : subject?.type === "prompt" ? t("likes.likedYourPrompt") : t("likes.likedYou");

  return (
    <>
      <div className="flex items-start gap-1">
        <button
          type="button"
          onClick={onView}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-champagne/50">
            {photo ? (
              <Image src={photo.src} alt="" fill sizes="64px" unoptimized={shouldSkipOptimization(photo.src)} className="object-cover" />
            ) : null}
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-2 font-display text-2xl leading-tight font-semibold text-strong">
              {profile.firstName}{" "}
              <span className="font-medium text-foreground/80">{profile.age}</span>
              {kind === "super" ? (
                <Star className="size-4 fill-olive text-olive dark:fill-champagne dark:text-champagne" aria-label={t("likes.superLike")} />
              ) : null}
            </span>
            <span className="block text-sm text-muted-foreground">
              {cityLabel(profile.city)} · {what}
            </span>
            {/* Visible text first in the button name (WCAG 2.5.3), then what it does. */}
            <span className="sr-only">{t("likes.viewProfile", { name: profile.firstName })}</span>
          </span>
        </button>
        <SafetyMenu
          target={{ id: profile.id, name: profile.firstName, photos: profile.photos }}
          onDone={(outcome) => {
            if (outcome !== "reported") onBlocked();
          }}
        />
      </div>

      {subject ? (
        <div className="-rotate-1 rounded-2xl border border-champagne bg-ivory p-2 dark:border-border dark:bg-night-raised">
          {subject.type === "photo" ? (
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl">
              <Image
                src={subject.src}
                alt={subject.alt}
                fill
                sizes="(min-width: 640px) 280px, 90vw"
                unoptimized={shouldSkipOptimization(subject.src)}
                className="object-cover"
              />
            </div>
          ) : (
            <div className="p-2">
              <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">{subject.question}</p>
              <p className="mt-1 font-display text-xl leading-snug font-semibold text-strong">{subject.answer}</p>
            </div>
          )}
        </div>
      ) : null}

      {note ? (
        <blockquote className="rounded-2xl bg-peach/40 px-4 py-3 dark:bg-night-raised">
          <span className="sr-only">{t("likes.theirNote")}: </span>
          <p className="font-display text-xl leading-snug text-strong italic">“{note}”</p>
        </blockquote>
      ) : null}

      <div className="mt-auto flex gap-2">
        <Button className="flex-1" onClick={onLikeBack} disabled={busy}>
          <Heart aria-hidden />
          {t("likes.likeBack")}
        </Button>
        <Button variant="ghost" onClick={onPass} disabled={busy}>
          {t("likes.pass")}
        </Button>
      </div>
    </>
  );
}
