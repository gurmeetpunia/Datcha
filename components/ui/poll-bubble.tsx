import { BarChart3 } from "lucide-react";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type PollOption = { id: string; label: string; votes: number };

type PollBubbleProps = {
  question: string;
  options: PollOption[];
  /** The option this user voted for, if any */
  votedOptionId?: string | null;
  onVote?: (optionId: string) => void;
  className?: string;
  /** Heading level for the question: h3 inside a sectioned page, h2 directly under a page title. */
  headingAs?: "h2" | "h3";
};

/** The auto icebreaker poll that opens every new match. Centred, like a system card. */
function PollBubble({ question, options, votedOptionId, onVote, className, headingAs: Heading = "h3" }: PollBubbleProps) {
  const total = options.reduce((sum, option) => sum + option.votes, 0);
  const hasVoted = Boolean(votedOptionId);

  return (
    <section
      aria-label={t("chat.pollLabel")}
      className={cn(
        "mx-auto w-full max-w-sm rounded-[var(--radius-card)] border border-champagne bg-ivory p-4 shadow-warm-sm dark:border-border dark:bg-night-raised",
        className,
      )}
    >
      <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        <BarChart3 className="size-4" aria-hidden />
        {t("chat.pollLabel")}
      </p>
      <Heading className="mt-2 font-display text-2xl font-semibold text-strong">{question}</Heading>
      <ul className="mt-3 flex flex-col gap-2">
        {options.map((option) => {
          const percent = total === 0 ? 0 : Math.round((option.votes / total) * 100);
          const chosen = option.id === votedOptionId;
          return (
            <li key={option.id}>
              <button
                type="button"
                onClick={onVote ? () => onVote(option.id) : undefined}
                disabled={!onVote || hasVoted}
                aria-pressed={chosen}
                aria-label={t("chat.voteFor", { option: option.label })}
                className={cn(
                  "relative flex min-h-11 w-full items-center justify-between overflow-hidden rounded-full border px-4 text-left text-[15px] font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/40 disabled:cursor-default",
                  chosen ? "border-terracotta" : "border-champagne dark:border-border",
                  !hasVoted && onVote && "hover:bg-champagne/40",
                )}
              >
                {hasVoted ? (
                  <span
                    aria-hidden
                    className="absolute inset-y-0 left-0 bg-peach/60 transition-[width] duration-300 ease-(--ease-soft) dark:bg-terracotta/30"
                    style={{ width: `${percent}%` }}
                  />
                ) : null}
                <span className="relative">{option.label}</span>
                {hasVoted ? <span className="relative text-sm text-muted-foreground">{percent}%</span> : null}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">
        {hasVoted ? `${t("chat.youVoted")} · ` : ""}
        {total === 1 ? t("chat.voteOne") : t("chat.votes", { count: total })}
      </p>
    </section>
  );
}

export { PollBubble };
export type { PollOption };
