import { Check, CheckCheck } from "lucide-react";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type ChatBubbleProps = {
  mine: boolean;
  body: string | null;
  /** Pre-formatted time, e.g. "9:41 pm" */
  time: string;
  /** For the sender's own messages */
  status?: "sent" | "read";
  deleted?: boolean;
  replyTo?: { name: string; body: string } | null;
  reactions?: { emoji: string; count: number }[];
  className?: string;
};

function ChatBubble({ mine, body, time, status, deleted, replyTo, reactions, className }: ChatBubbleProps) {
  return (
    <div className={cn("flex w-full", mine ? "justify-end" : "justify-start", className)}>
      <div className="flex max-w-[80%] flex-col gap-1">
        <div
          className={cn(
            "rounded-3xl px-4 py-2.5 text-[15px] leading-relaxed",
            deleted
              ? "border border-dashed border-champagne bg-transparent text-muted-foreground italic dark:border-border"
              : mine
                ? "rounded-br-md bg-burgundy text-cream dark:bg-peach dark:text-night"
                : "rounded-bl-md border border-champagne bg-card text-card-foreground dark:border-border",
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
            ) : (
              <Check className="size-4" aria-label={t("chat.sent")} />
            )
          ) : null}
        </div>
      </div>
    </div>
  );
}

export { ChatBubble };
