import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon?: LucideIcon;
  title: string;
  body?: string;
  /** Optional handwritten aside in Caveat. Use at most one per screen. */
  aside?: string;
  action?: React.ReactNode;
  className?: string;
};

function EmptyState({ icon: Icon, title, body, aside, action, className }: EmptyStateProps) {
  return (
    <section
      className={cn(
        "mx-auto flex max-w-md flex-col items-center gap-4 rounded-[var(--radius-card)] border border-dashed border-champagne px-6 py-12 text-center dark:border-border",
        className,
      )}
    >
      {Icon ? (
        <span className="grid size-16 place-items-center rounded-full bg-peach/50 text-burgundy dark:bg-night-raised dark:text-peach">
          <Icon className="size-7" aria-hidden />
        </span>
      ) : null}
      <h2 className="font-display text-3xl leading-tight font-semibold text-strong">{title}</h2>
      {body ? <p className="text-[15px] leading-relaxed text-muted-foreground">{body}</p> : null}
      {aside ? (
        <p className="-rotate-2 font-hand text-2xl text-terracotta-700 dark:text-terracotta-300">{aside}</p>
      ) : null}
      {action}
    </section>
  );
}

export { EmptyState };
