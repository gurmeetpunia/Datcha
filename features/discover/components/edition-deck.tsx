"use client";

import * as React from "react";
import { AnimatePresence, MotionConfig, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { Sparkles, Undo2 } from "lucide-react";
import { ActionBar } from "@/components/ui/action-bar";
import { Button } from "@/components/ui/button";
import { EditionCard } from "@/components/ui/edition-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PostcardComposer, type PostcardSubject } from "@/components/ui/postcard-composer";
import { toast } from "@/components/ui/toast";
import { swipe, undoPass } from "@/features/discover/actions";
import { SafetyMenu } from "@/features/safety/components/safety-menu";
import type { Viewer } from "@/features/discover/queries";
import { MatchOverlay, type MatchMoment } from "@/features/matches/components/match-overlay";
import { cityLabel } from "@/lib/format";
import { t } from "@/lib/i18n";
import type { LikedItem, PublicProfile } from "@/types/domain";

type EditionDeckProps = {
  profiles: PublicProfile[];
  total: number;
  issueLabel: string;
  undoLeft: boolean;
  hasPassToday: boolean;
  viewer: Viewer;
  dropTime: string;
};

type Draft = { profile: PublicProfile; kind: "like" | "super"; item: LikedItem | null; subject: PostcardSubject | null };

/** Drag distance (px) or flick speed (px/s) that counts as a swipe. */
const SWIPE_OFFSET = 120;
const SWIPE_VELOCITY = 700;

function defaultItem(profile: PublicProfile): LikedItem | null {
  const photo = profile.photos[0];
  if (photo) return { type: "photo", id: photo.id };
  const prompt = profile.prompts[0];
  return prompt ? { type: "prompt", id: prompt.id } : null;
}

function subjectFor(profile: PublicProfile, item: LikedItem | null): PostcardSubject | null {
  if (!item) return null;
  if (item.type === "photo") {
    const photo = profile.photos.find((p) => p.id === item.id);
    return photo ? { type: "photo", src: photo.src, alt: photo.alt } : null;
  }
  const prompt = profile.prompts.find((p) => p.id === item.id);
  return prompt ? { type: "prompt", question: prompt.question, answer: prompt.answer } : null;
}

function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

/**
 * Today's edition, one profile at a time. Drag right (or ♥, or →) opens the postcard composer;
 * drag left (or ✕, or ←) passes. The database decides matches; when one happens the match
 * moment opens. Every gesture has a button and a key.
 */
export function EditionDeck({ profiles, total, issueLabel, undoLeft, hasPassToday, viewer, dropTime }: EditionDeckProps) {
  const [queue, setQueue] = React.useState(profiles);
  const [passed, setPassed] = React.useState<PublicProfile[]>([]);
  const [direction, setDirection] = React.useState<1 | -1>(1);
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [moment, setMoment] = React.useState<MatchMoment | null>(null);
  const [busy, setBusy] = React.useState(false);
  // The free undo is per day: once it's spent here, later passes don't offer it again.
  const [undoAvailable, setUndoAvailable] = React.useState(undoLeft);
  const [canUndo, setCanUndo] = React.useState(undoLeft && hasPassToday);
  const [announcement, setAnnouncement] = React.useState("");
  const reduceMotion = useReducedMotion();

  const current = queue[0];
  const position = total - queue.length + 1;

  const advance = React.useCallback(
    (dir: 1 | -1) => {
      setDirection(dir);
      setQueue((q) => q.slice(1));
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    },
    [reduceMotion],
  );

  const pass = React.useCallback(
    async (profile: PublicProfile) => {
      if (busy) return;
      setBusy(true);
      advance(-1);
      const result = await swipe({ targetId: profile.id, kind: "pass", likedItem: null, note: "" });
      setBusy(false);
      if (!result.ok) {
        toast.error(result.message);
        setQueue((q) => [profile, ...q]);
        return;
      }
      setPassed((p) => [...p, profile]);
      if (undoAvailable) setCanUndo(true);
      setAnnouncement(t("edition.passed", { name: profile.firstName }));
    },
    [advance, busy, undoAvailable],
  );

  const openComposer = React.useCallback((profile: PublicProfile, kind: "like" | "super", item?: LikedItem) => {
    const chosen = item ?? defaultItem(profile);
    setDraft({ profile, kind, item: chosen, subject: subjectFor(profile, chosen) });
  }, []);

  async function sendLike(note: string): Promise<boolean> {
    if (!draft) return false;
    const { profile, kind, item } = draft;
    const result = await swipe({ targetId: profile.id, kind, likedItem: item, note });
    if (!result.ok) {
      toast.error(result.message);
      return false;
    }
    advance(1);
    setAnnouncement(t("edition.liked", { name: profile.firstName }));
    if (result.matchId) {
      setMoment({
        matchId: result.matchId,
        other: { name: profile.firstName, photo: profile.photos[0] ?? null },
        me: viewer,
        city: cityLabel(profile.city),
      });
    }
    return true;
  }

  async function undo() {
    setBusy(true);
    const result = await undoPass();
    setBusy(false);
    setCanUndo(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setUndoAvailable(false);
    // A pass from this visit goes straight back to the front of the queue. One from an earlier
    // visit isn't in `passed`; undoPass refreshes the page, whose new profile list remounts the deck.
    const restored = passed.find((p) => p.id === result.targetId);
    if (!restored) return;
    setPassed((p) => p.filter((x) => x.id !== restored.id));
    setDirection(1);
    setQueue((q) => [restored, ...q.filter((x) => x.id !== restored.id)]);
    toast(t("edition.restored", { name: restored.firstName }));
    setAnnouncement(t("edition.restored", { name: restored.firstName }));
  }

  // ← passes, → opens the like composer, unless a dialog is open or the user is typing.
  React.useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!current || draft || moment || isTyping(event.target) || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        void pass(current);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        openComposer(current, "like");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, draft, moment, pass, openComposer]);

  return (
    <MotionConfig reducedMotion="user">
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      {current ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
            <span>{t("edition.counter", { index: Math.max(1, position), total })}</span>
            <span className="flex items-center gap-2">
              <span className="hidden sm:inline">{t("edition.swipeHint")}</span>
              <SafetyMenu
                key={current.id}
                target={{ id: current.id, name: current.firstName, photos: current.photos }}
                onDone={(outcome) => {
                  // A blocked person leaves the deck at once.
                  if (outcome !== "reported") advance(-1);
                }}
              />
            </span>
          </div>

          <div className="relative">
            <AnimatePresence mode="popLayout" custom={direction} initial={false}>
              <SwipeCard
                key={current.id}
                profile={current}
                issueLabel={issueLabel}
                direction={direction}
                onPass={() => void pass(current)}
                onLike={(item) => openComposer(current, "like", item)}
              />
            </AnimatePresence>
          </div>

          <ActionBar
            className="sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] z-10 py-2 lg:bottom-6"
            disabled={busy}
            onPass={() => void pass(current)}
            onSuper={() => openComposer(current, "super")}
            onLike={() => openComposer(current, "like")}
            onUndo={canUndo ? () => void undo() : undefined}
          />
        </div>
      ) : (
        <EmptyState
          icon={Sparkles}
          title={t("edition.doneTitle")}
          body={t("edition.doneBody", { dropTime })}
          action={
            canUndo ? (
              <Button variant="outline" onClick={() => void undo()} disabled={busy}>
                <Undo2 aria-hidden />
                {t("actions.undo")}
              </Button>
            ) : undefined
          }
        />
      )}

      <PostcardComposer
        open={draft !== null}
        onOpenChange={(open) => (open ? undefined : setDraft(null))}
        name={draft?.profile.firstName ?? ""}
        subject={draft?.subject ?? null}
        onSend={sendLike}
      />

      <MatchOverlay moment={moment} onClose={() => setMoment(null)} />
    </MotionConfig>
  );
}

function SwipeCard({
  profile,
  issueLabel,
  direction,
  onPass,
  onLike,
}: {
  profile: PublicProfile;
  issueLabel: string;
  direction: 1 | -1;
  onPass: () => void;
  onLike: (item?: LikedItem) => void;
}) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-260, 260], [-8, 8]);
  const likeOpacity = useTransform(x, [30, SWIPE_OFFSET], [0, 1]);
  const passOpacity = useTransform(x, [-SWIPE_OFFSET, -30], [1, 0]);

  return (
    <motion.div
      style={{ x, rotate }}
      drag="x"
      dragSnapToOrigin
      dragElastic={0.5}
      onDragEnd={(_, info) => {
        if (info.offset.x > SWIPE_OFFSET || info.velocity.x > SWIPE_VELOCITY) onLike();
        else if (info.offset.x < -SWIPE_OFFSET || info.velocity.x < -SWIPE_VELOCITY) onPass();
      }}
      custom={direction}
      variants={{
        enter: { opacity: 0, y: 24 },
        center: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } },
        exit: (dir: 1 | -1) => ({ x: dir * 640, rotate: dir * 14, opacity: 0, transition: { duration: 0.3, ease: "easeIn" } }),
      }}
      initial="enter"
      animate="center"
      exit="exit"
      // Images would otherwise start a native drag and steal the gesture.
      className="relative cursor-grab touch-pan-y active:cursor-grabbing [&_img]:pointer-events-none [&_img]:select-none"
    >
      <motion.span
        aria-hidden
        style={{ opacity: likeOpacity }}
        className="pointer-events-none absolute top-16 left-6 z-10 -rotate-12 rounded-xl border-4 border-olive bg-cream/90 px-4 py-1 font-display text-4xl font-bold text-olive-700 uppercase"
      >
        {t("edition.stampLike")}
      </motion.span>
      <motion.span
        aria-hidden
        style={{ opacity: passOpacity }}
        className="pointer-events-none absolute top-16 right-6 z-10 rotate-12 rounded-xl border-4 border-burgundy bg-cream/90 px-4 py-1 font-display text-4xl font-bold text-burgundy uppercase"
      >
        {t("edition.stampPass")}
      </motion.span>
      <EditionCard profile={profile} issueLabel={issueLabel} onLike={(item) => onLike(item)} />
    </motion.div>
  );
}
