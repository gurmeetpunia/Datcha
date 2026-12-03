import { shouldSkipOptimization } from "@/lib/images";
import Image from "next/image";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type ConversationRowProps = {
  href: string;
  name: string;
  photo: { src: string; alt: string };
  preview: string;
  /** Pre-formatted time, e.g. "9:41 pm" or "Tue" */
  time: string;
  unread?: number;
  isNewMatch?: boolean;
  active?: boolean;
  online?: boolean;
  className?: string;
};

function ConversationRow({
  href,
  name,
  photo,
  preview,
  time,
  unread = 0,
  isNewMatch,
  active,
  online,
  className,
}: ConversationRowProps) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-18 items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors duration-200 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40",
        active && "bg-muted",
        className,
      )}
    >
      <span className="relative size-14 shrink-0">
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes="56px"
          unoptimized={shouldSkipOptimization(photo.src)}
          className="rounded-full object-cover"
        />
        {online ? (
          <span
            aria-hidden
            className="absolute right-0 bottom-0 size-3.5 rounded-full border-2 border-background bg-olive"
          />
        ) : null}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate font-display text-xl font-semibold text-strong">{name}</span>
          <time className="shrink-0 text-xs text-muted-foreground">{time}</time>
        </span>
        <span className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "truncate text-sm",
              unread > 0 || isNewMatch ? "font-semibold text-foreground" : "text-muted-foreground",
            )}
          >
            {isNewMatch ? t("chat.newMatch") : preview}
          </span>
          {unread > 0 ? (
            <span className="grid min-w-6 shrink-0 place-items-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground">
              <span aria-hidden>{unread}</span>
              <span className="sr-only">{t("chat.unread", { count: unread })}</span>
            </span>
          ) : null}
        </span>
      </span>
    </Link>
  );
}

export { ConversationRow };
