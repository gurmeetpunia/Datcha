"use client";

import { shouldSkipOptimization } from "@/lib/images";
import * as React from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { product } from "@/config/product";
import { postcardNoteSchema } from "@/features/discover/schema";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type PostcardSubject =
  | { type: "photo"; src: string; alt: string }
  | { type: "prompt"; question: string; answer: string };

type PostcardComposerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** First name of the person being liked */
  name: string;
  /** What was liked: shown as the "front" of the postcard */
  subject: PostcardSubject | null;
  /**
   * Called with the validated note ("" for a plain like). Resolve `false` to keep the sheet open
   * with the draft (the caller shows its own error); anything else closes it.
   */
  onSend: (note: string) => void | boolean | Promise<void | boolean>;
};

/**
 * Bottom sheet for postcard likes. The note is optional but the UI leans
 * toward writing one: "Send postcard" is primary, "Just like" is secondary.
 */
function PostcardComposer({ open, onOpenChange, name, subject, onSend }: PostcardComposerProps) {
  const max = product.postcard.noteMaxLength;
  const [note, setNote] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);
  const noteId = React.useId();
  const counterId = React.useId();
  const errorId = React.useId();

  /** Reset the draft whenever the sheet closes, so the next postcard starts blank. */
  function handleOpenChange(next: boolean) {
    if (!next) {
      setNote("");
      setError(null);
      setPending(false);
    }
    onOpenChange(next);
  }

  async function submit(withNote: boolean) {
    const parsed = postcardNoteSchema.safeParse(withNote ? note : "");
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? t("postcard.tooLong", { max }));
      return;
    }
    setPending(true);
    const sent = await onSend(parsed.data);
    if (sent === false) {
      // The caller surfaced its own error; keep the draft so nothing is lost.
      setPending(false);
      return;
    }
    handleOpenChange(false);
  }

  const remaining = max - note.length;
  const hasNote = note.trim().length > 0;

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent side="bottom" className="mx-auto w-full max-w-lg lg:bottom-6 lg:rounded-[var(--radius-card)] lg:border">
        <SheetHeader>
          <SheetTitle>{t("postcard.title")}</SheetTitle>
          <SheetDescription>
            {subject?.type === "photo" ? t("postcard.likedPhoto") : t("postcard.likedPrompt")} · {name}
          </SheetDescription>
        </SheetHeader>

        <form
          className="flex flex-col gap-4 overflow-y-auto px-5"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(true);
          }}
        >
          {subject ? (
            <div className="-rotate-1 rounded-2xl border border-champagne bg-ivory p-3 shadow-warm-sm dark:border-border dark:bg-night-raised">
              {subject.type === "photo" ? (
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl">
                  <Image
                    src={subject.src}
                    alt={subject.alt}
                    fill
                    sizes="480px"
                    unoptimized={shouldSkipOptimization(subject.src)}
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="p-2">
                  <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                    {subject.question}
                  </p>
                  <p className="mt-2 font-display text-2xl leading-tight font-semibold text-strong">
                    {subject.answer}
                  </p>
                </div>
              )}
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <Label htmlFor={noteId} className="text-sm font-semibold">
                {t("postcard.noteLabel")}
              </Label>
              <span className="font-hand text-lg text-terracotta-700 dark:text-terracotta-300">
                {t("postcard.nudge")}
              </span>
            </div>
            <Textarea
              id={noteId}
              value={note}
              maxLength={max}
              rows={3}
              placeholder={t("postcard.notePlaceholder")}
              aria-describedby={error ? `${counterId} ${errorId}` : counterId}
              aria-invalid={error ? true : undefined}
              onChange={(event) => {
                setNote(event.target.value);
                if (error) setError(null);
              }}
            />
            <p
              id={counterId}
              aria-live="polite"
              className={cn("text-right text-xs text-muted-foreground", remaining <= 10 && "text-destructive")}
            >
              {t("postcard.counter", { count: note.length, max })}
            </p>
            {error ? (
              <p id={errorId} role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
          </div>

          <SheetFooter className="px-0 pb-5">
            <Button type="submit" size="lg" disabled={pending || !hasNote}>
              {t("postcard.sendWithNote")}
            </Button>
            <Button type="button" variant="ghost" size="md" disabled={pending} onClick={() => void submit(false)}>
              {t("postcard.sendPlain")}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export { PostcardComposer };
