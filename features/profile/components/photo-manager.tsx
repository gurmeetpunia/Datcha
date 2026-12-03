"use client";

import * as React from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, Star, Trash2 } from "lucide-react";
import { toast } from "@/components/ui/toast";
import { product } from "@/config/product";
import { deletePhoto, registerPhoto, reorderPhotos } from "@/features/profile/photo-actions";
import { compressPhoto, type CompressError } from "@/lib/image-compress";
import { shouldSkipOptimization } from "@/lib/images";
import { t, type MessageKey } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export type ManagedPhoto = { id: string; url: string | null };

const compressErrors: Record<CompressError, MessageKey> = {
  wrong_type: "onboarding.photos.wrongType",
  too_big: "onboarding.photos.tooBig",
  decode_failed: "onboarding.photos.uploadFailed",
};

const iconButton =
  "inline-flex size-11 items-center justify-center rounded-full bg-cream/90 text-espresso shadow-warm-sm outline-none hover:bg-cream focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-40";

/**
 * Upload, reorder, remove and choose the main photo. The first photo is the
 * main one. Every action has a button (no drag needed), so it works by keyboard.
 */
export function PhotoManager({ userId, photos }: { userId: string; photos: ManagedPhoto[] }) {
  const { max } = product.profile.photos;
  const [order, setOrder] = React.useState(photos);
  const [uploading, setUploading] = React.useState(0);
  const [busy, startTransition] = React.useTransition();
  const [status, setStatus] = React.useState("");
  const inputId = React.useId();

  // Server is the source of truth; resync whenever it sends a new list.
  const [prevPhotos, setPrevPhotos] = React.useState(photos);
  if (photos !== prevPhotos) {
    setPrevPhotos(photos);
    setOrder(photos);
  }

  const total = order.length + uploading;

  async function uploadOne(file: File) {
    const compressed = await compressPhoto(file);
    if (!compressed.ok) {
      toast.error(t(compressErrors[compressed.error]));
      return;
    }
    const path = `${userId}/${crypto.randomUUID()}.webp`;
    const supabase = createClient();
    const { error } = await supabase.storage
      .from("photos")
      .upload(path, compressed.blob, { contentType: "image/webp", upsert: false });
    if (error) {
      toast.error(t("onboarding.photos.uploadFailed"));
      return;
    }
    const result = await registerPhoto({ path });
    if (!result.ok) toast.error(result.message ?? t("onboarding.photos.uploadFailed"));
  }

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const room = Math.max(0, max - order.length);
    const batch = Array.from(files).slice(0, room);
    if (files.length > room) toast(t("errors.photoLimit", { max }));
    setUploading((n) => n + batch.length);
    setStatus(t("onboarding.photos.uploading"));
    for (const file of batch) {
      try {
        await uploadOne(file);
      } finally {
        setUploading((n) => n - 1);
      }
    }
    setStatus("");
  }

  function saveOrder(next: ManagedPhoto[]) {
    setOrder(next);
    startTransition(async () => {
      const result = await reorderPhotos({ photoIds: next.map((p) => p.id) });
      if (!result.ok) {
        toast.error(result.message ?? t("errors.saveFailed"));
        setOrder(photos);
      }
    });
  }

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    const [item] = next.splice(index, 1);
    if (!item) return;
    next.splice(target, 0, item);
    saveOrder(next);
    setStatus(t("onboarding.photos.count", { count: target + 1, max: order.length }));
  }

  function remove(photo: ManagedPhoto) {
    setOrder((prev) => prev.filter((p) => p.id !== photo.id));
    startTransition(async () => {
      const result = await deletePhoto({ photoId: photo.id });
      if (!result.ok) {
        toast.error(result.message ?? t("errors.saveFailed"));
        setOrder(photos);
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-busy={busy || uploading > 0}>
        {order.map((photo, index) => (
          <li
            key={photo.id}
            className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-champagne/50 shadow-warm-sm"
          >
            {photo.url ? (
              <Image
                src={photo.url}
                alt={t("onboarding.photos.alt", { index: index + 1 })}
                fill
                sizes="(min-width: 640px) 200px, 50vw"
                unoptimized={shouldSkipOptimization(photo.url)}
                className="object-cover"
              />
            ) : (
              <span className="grid h-full place-items-center p-3 text-center text-sm text-muted-foreground">
                {t("onboarding.photos.unavailable")}
              </span>
            )}
            {index === 0 ? (
              <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-burgundy px-2.5 py-1 text-xs font-semibold text-cream">
                <Star className="size-3.5" aria-hidden />
                {t("onboarding.photos.primary")}
              </span>
            ) : null}
            <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-1">
              <div className="flex gap-1">
                <button
                  type="button"
                  className={iconButton}
                  disabled={index === 0 || busy}
                  onClick={() => move(index, -1)}
                  aria-label={t("onboarding.photos.moveEarlier", { index: index + 1 })}
                >
                  <ArrowLeft className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  className={iconButton}
                  disabled={index === order.length - 1 || busy}
                  onClick={() => move(index, 1)}
                  aria-label={t("onboarding.photos.moveLater", { index: index + 1 })}
                >
                  <ArrowRight className="size-4" aria-hidden />
                </button>
              </div>
              <div className="flex gap-1">
                {index !== 0 ? (
                  <button
                    type="button"
                    className={iconButton}
                    disabled={busy}
                    onClick={() => move(index, -index)}
                    aria-label={t("onboarding.photos.makePrimary")}
                    title={t("onboarding.photos.makePrimary")}
                  >
                    <Star className="size-4" aria-hidden />
                  </button>
                ) : null}
                <button
                  type="button"
                  className={cn(iconButton, "text-destructive")}
                  disabled={busy}
                  onClick={() => remove(photo)}
                  aria-label={t("onboarding.photos.remove", { index: index + 1 })}
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            </div>
          </li>
        ))}
        {Array.from({ length: uploading }, (_, i) => (
          <li
            key={`uploading-${i}`}
            className="grid aspect-[4/5] place-items-center rounded-[var(--radius-card)] bg-champagne/40 text-muted-foreground"
          >
            <Loader2 className="size-6 animate-spin" aria-hidden />
            <span className="sr-only">{t("onboarding.photos.uploading")}</span>
          </li>
        ))}
        {total < max ? (
          <li className="aspect-[4/5]">
            <label
              htmlFor={inputId}
              className="flex h-full cursor-pointer flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] border-2 border-dashed border-champagne text-strong transition-colors duration-200 hover:bg-champagne/30 has-focus-visible:ring-3 has-focus-visible:ring-ring/40 dark:border-border"
            >
              <ImagePlus className="size-7" aria-hidden />
              <span className="font-medium">{t("onboarding.photos.add")}</span>
              <input
                id={inputId}
                type="file"
                accept={product.profile.photos.mimeTypes.join(",")}
                multiple
                className="sr-only"
                onChange={(event) => {
                  void onFiles(event.target.files);
                  event.target.value = "";
                }}
              />
            </label>
          </li>
        ) : null}
      </ol>
      <p className="text-sm text-muted-foreground">
        {t("onboarding.photos.count", { count: order.length, max })} · {t("onboarding.photos.hint")}
      </p>
      <p className="sr-only" aria-live="polite">
        {status}
      </p>
    </div>
  );
}
