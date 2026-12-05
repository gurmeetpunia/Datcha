"use client";

import * as React from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { t } from "@/lib/i18n";
import { shouldSkipOptimization } from "@/lib/images";
import { cn } from "@/lib/utils";
import type { ProfilePhoto } from "@/types/domain";
import { reportUser } from "../actions";
import { REPORT_DETAILS_MAX, REPORT_REASONS, type ReportReason } from "../schema";

export type ReportTarget = { id: string; name: string; photos?: ProfilePhoto[] };

type ReportDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: ReportTarget;
  /** Reporting a specific chat message */
  messageId?: string | null;
  /** Called after a successful report; `blocked` if they chose to block too. */
  onReported?: (blocked: boolean) => void;
};

/** Report someone: a reason, optionally the photo, optional details, and "also block". */
export function ReportDialog({ open, onOpenChange, target, messageId = null, onReported }: ReportDialogProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="mx-auto max-h-[92dvh] w-full max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{t("safety.reportTitle", { name: target.name })}</SheetTitle>
          <SheetDescription>{t("safety.reportBody", { name: target.name })}</SheetDescription>
        </SheetHeader>
        {/* Mounted only while open, so every report starts from a blank form. */}
        <ReportForm
          target={target}
          messageId={messageId}
          onSent={(blocked) => {
            onOpenChange(false);
            onReported?.(blocked);
          }}
        />
      </SheetContent>
    </Sheet>
  );
}

function ReportForm({
  target,
  messageId,
  onSent,
}: {
  target: ReportTarget;
  messageId: string | null;
  onSent: (blocked: boolean) => void;
}) {
  const [reason, setReason] = React.useState<ReportReason | null>(messageId ? "harassment" : null);
  const [photoId, setPhotoId] = React.useState<string | null>(null);
  const [details, setDetails] = React.useState("");
  const [alsoBlock, setAlsoBlock] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const formId = React.useId();


  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!reason) return;
    setBusy(true);
    const result = await reportUser({
      targetId: target.id,
      reason,
      details,
      messageId,
      photoId: reason === "inappropriate_photos" ? photoId : null,
      alsoBlock,
    });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast(alsoBlock ? t("safety.reportedAndBlocked", { name: target.name }) : t("safety.reported"));
    onSent(alsoBlock);
  }

  const photos = target.photos ?? [];

  return (
        <form id={formId} onSubmit={(e) => void submit(e)} className="flex flex-col gap-5 px-4 pb-6">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-semibold">{t("safety.reasonLabel")}</legend>
            {REPORT_REASONS.map((value) => (
              <label
                key={value}
                className={cn(
                  "flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border px-4 text-[15px] has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/40",
                  reason === value ? "border-terracotta bg-peach/30 dark:bg-terracotta/15" : "border-champagne dark:border-border",
                )}
              >
                <input
                  type="radio"
                  name="reason"
                  value={value}
                  checked={reason === value}
                  onChange={() => setReason(value)}
                  className="size-4 accent-terracotta"
                />
                {t(`safety.reasons.${value}`)}
              </label>
            ))}
          </fieldset>

          {reason === "inappropriate_photos" && photos.length > 0 ? (
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">{t("safety.photoLabel")}</legend>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {photos.map((photo, index) => (
                  <label
                    key={photo.id}
                    className={cn(
                      "relative size-20 shrink-0 cursor-pointer overflow-hidden rounded-2xl border-2 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/40",
                      photoId === photo.id ? "border-terracotta" : "border-transparent",
                    )}
                  >
                    <input
                      type="radio"
                      name="photo"
                      className="sr-only"
                      checked={photoId === photo.id}
                      onChange={() => setPhotoId(photo.id)}
                      aria-label={t("safety.photoOption", { index: index + 1 })}
                    />
                    <Image
                      src={photo.src}
                      alt=""
                      fill
                      sizes="80px"
                      unoptimized={shouldSkipOptimization(photo.src)}
                      className="object-cover"
                    />
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          <div className="flex flex-col gap-2">
            <label htmlFor={`${formId}-details`} className="text-sm font-semibold">
              {t("safety.detailsLabel")}
            </label>
            <Textarea
              id={`${formId}-details`}
              value={details}
              maxLength={REPORT_DETAILS_MAX}
              rows={3}
              onChange={(e) => setDetails(e.target.value)}
              aria-describedby={`${formId}-hint`}
            />
            <p id={`${formId}-hint`} className="text-xs text-muted-foreground">
              {t("safety.detailsHint", { max: REPORT_DETAILS_MAX })}
            </p>
          </div>

          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
            <input
              type="checkbox"
              checked={alsoBlock}
              onChange={(e) => setAlsoBlock(e.target.checked)}
              className="size-5 accent-terracotta"
            />
            {t("safety.alsoBlock", { name: target.name })}
          </label>

          <Button type="submit" variant="destructive" disabled={!reason || busy}>
            {t("safety.sendReport")}
          </Button>
        </form>
  );
}
