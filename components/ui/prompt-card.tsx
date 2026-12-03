import { LikeTarget } from "@/components/ui/like-target";
import { cn } from "@/lib/utils";

type PromptCardProps = {
  question: string;
  answer: string;
  /** When set, shows a "like this" target that calls back (opens PostcardComposer). */
  like?: { label: string; onLike: () => void };
  className?: string;
};

function PromptCard({ question, answer, like, className }: PromptCardProps) {
  return (
    <figure
      data-slot="prompt-card"
      className={cn(
        "relative rounded-[var(--radius-card)] border border-champagne bg-card p-6 pb-7 shadow-warm dark:border-border",
        className,
      )}
    >
      <figcaption className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        {question}
      </figcaption>
      <blockquote className="mt-3 pr-12 font-display text-[1.75rem] leading-[1.15] font-semibold text-strong">
        {answer}
      </blockquote>
      {like ? <LikeTarget label={like.label} onLike={like.onLike} className="absolute right-4 bottom-4" /> : null}
    </figure>
  );
}

export { PromptCard };
