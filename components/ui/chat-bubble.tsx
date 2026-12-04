import type * as React from "react";
import Image from "next/image";
import { Check, CheckCheck, Clock } from "lucide-react";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type ChatBubbleProps = {
  mine: boolean;
  body: string | null;
  /** Pre-formatted time, e.g. "9:41 pm" */
  time: string;
  /** For the sender's own messages */
  status?: "sending" | "sent" | "read";
  deleted?: boolean;
  /** A photo message. `src` may be a signed URL or a local preview while uploading. */
  image?: { src: string; alt: string } | null;
  replyTo?: { name: string; body: string } | null;
  reactions?: { emoji: string; count: number; mine?: boolean }[];
  /** Message menu (reply, react, delete), shown beside the bubble */
  actions?: React.ReactNode;
  className?: string;
};

function ChatBubble({
  mine,
  body,
  time,
  status,
  deleted,
  image,
  replyTo,
  reactions,
  actions,
  className,
}: ChatBubbleProps) {
  const showImage = image && !deleted;
  return (
    <div className={cn("group flex w-full items-center gap-1", mine ? "flex-row-reverse" : "flex-row", className)}>
      <div className={cn("flex max-w-[80%] flex-col gap-1", mine ? "items-end" : "items-start")}>
        <div
          className={cn(
            "rounded-3xl text-[15px] leading-relaxed break-words whitespace-pre-wrap",
            showImage && !body && !replyTo ? "overflow-hidden p-1" : "px-4 py-2.5",
            deleted
              ? "border border-dashed border-champagne bg-transparent text-muted-foreground italic dark:border-border"
              : mine
                ? "rounded-br-md bg-burgundy text-cream dark:bg-peach dark:text-night"
                : "rounded-bl-md border border-champagne bg-card text-card-foreground dark:border-border",
            status === "sending" && "opacity-75",
          )}
        >
          {replyTo && !deleted ? (
            <div
              className={cn(
                "mb-2 rounded-xl border-l-2 px-3 py-1.5 text-sm",
                mine ? "border-peach bg-cream/10 dark:border-burgundy dark:bg-night/10" : "border-terracotta bg-muted",
              )}
            >
              <span className="sr-only">{t("chat.replyingTo", { name: replyTo.name })}: </span>
              <span aria-hidden className="block text-xs font-semibold opacity-80">
                {replyTo.name}
              </span>
              <span className="line-clamp-2 opacity-90">{replyTo.body}</span>
            </div>
          ) : null}
          {showImage ? (
            <Image
              src={image.src}
              alt={image.alt}
              width={480}
              height={640}
              unoptimized
              className="h-auto max-h-96 w-64 max-w-full rounded-[1.25rem] object-cover"
            />
          ) : null}
          {deleted ? t("chat.messageDeleted") : body}
        </div>
        <div
          className={cn(
            "flex items-center gap-2 px-2 text-xs text-muted-foreground",
            mine ? "justify-end" : "justify-start",
          )}
        >
          {reactions && reactions.length > 0 ? (
            <span className="rounded-full border border-champagne bg-card px-2 py-0.5 dark:border-border">
              {reactions.map((reaction) => (
                <span key={reaction.emoji}>
                  {reaction.emoji}
                  {reaction.count > 1 ? <span className="ml-0.5">{reaction.count}</span> : null}
                </span>
              ))}
            </span>
          ) : null}
          <time>{time}</time>
          {mine && status ? (
            status === "read" ? (
              <CheckCheck className="size-4 text-olive dark:text-champagne" aria-label={t("chat.read")} />
            ) : status === "sending" ? (
              <Clock className="size-3.5" aria-label={t("chat.sending")} />
            ) : (
              <Check className="size-4" aria-label={t("chat.sent")} />
            )
          ) : null}
        </div>
      </div>
      {actions ? <div className="shrink-0 self-center">{actions}</div> : null}
    </div>
  );
}

export { ChatBubble };
