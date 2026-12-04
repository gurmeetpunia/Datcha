"use client";

import * as React from "react";
import { ImagePlus, SendHorizontal, X } from "lucide-react";
import { product } from "@/config/product";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type MessageComposerProps = {
  name: string;
  draft: string;
  onDraftChange: (value: string) => void;
  replyTo: { name: string; body: string } | null;
  onCancelReply: () => void;
  onSend: () => void;
  onPhoto: (file: File) => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
};

const MAX_ROWS_PX = 160;

/** Message box. Enter sends, Shift+Enter is a new line. */
export function MessageComposer({
  name,
  draft,
  onDraftChange,
  replyTo,
  onCancelReply,
  onSend,
  onPhoto,
  textareaRef,
}: MessageComposerProps) {
  const fileRef = React.useRef<HTMLInputElement>(null);
  const canSend = draft.trim().length > 0 && draft.length <= product.chat.messageMaxLength;

  // Grow with the text up to a limit, then scroll.
  React.useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_ROWS_PX)}px`;
  }, [draft, textareaRef]);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (canSend) onSend();
      }}
      className="flex flex-col gap-2"
    >
      {replyTo ? (
        <div className="flex items-start gap-2 rounded-2xl border-l-2 border-terracotta bg-muted px-3 py-2 text-sm">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-muted-foreground">{t("chat.replyingTo", { name: replyTo.name })}</p>
            <p className="truncate">{replyTo.body}</p>
          </div>
          <button
            type="button"
            onClick={onCancelReply}
            aria-label={t("chat.cancelReply")}
            className="grid size-8 shrink-0 place-items-center rounded-full outline-none hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      ) : null}
      <div className="flex items-end gap-2">
        <input
          ref={fileRef}
          type="file"
          accept={product.profile.photos.mimeTypes.join(",")}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) onPhoto(file);
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          aria-label={t("chat.sendPhoto")}
          className="grid size-12 shrink-0 place-items-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          <ImagePlus className="size-6" aria-hidden />
        </button>
        <label className="sr-only" htmlFor="chat-composer">
          {t("chat.composerLabel", { name })}
        </label>
        <textarea
          id="chat-composer"
          ref={textareaRef}
          rows={1}
          value={draft}
          maxLength={product.chat.messageMaxLength}
          placeholder={t("chat.composerPlaceholder")}
          onChange={(event) => onDraftChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              if (canSend) onSend();
            }
          }}
          className="min-h-12 flex-1 resize-none rounded-3xl border border-champagne bg-card px-4 py-3 text-[15px] leading-normal outline-none placeholder:text-muted-foreground focus-visible:border-terracotta focus-visible:ring-3 focus-visible:ring-ring/30 dark:border-border"
        />
        <button
          type="submit"
          disabled={!canSend}
          aria-label={t("actions.send")}
          className={cn(
            "grid size-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-warm-sm outline-none transition-opacity focus-visible:ring-3 focus-visible:ring-ring/40",
            !canSend && "opacity-40",
          )}
        >
          <SendHorizontal className="size-5" aria-hidden />
        </button>
      </div>
    </form>
  );
}
