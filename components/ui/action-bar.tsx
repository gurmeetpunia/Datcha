import { Heart, Star, Undo2, X } from "lucide-react";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type ActionBarProps = {
  onPass: () => void;
  onSuper: () => void;
  onLike: () => void;
  /** Shown only when an undo is available (free once a day). */
  onUndo?: () => void;
  disabled?: boolean;
  className?: string;
};

const round =
  "inline-flex items-center justify-center rounded-full border shadow-warm transition-transform duration-200 ease-(--ease-soft) outline-none hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95 disabled:pointer-events-none disabled:opacity-50";

/** Button equivalents for every swipe gesture: pass (←), super, like (→). */
function ActionBar({ onPass, onSuper, onLike, onUndo, disabled, className }: ActionBarProps) {
  return (
    <div role="group" aria-label={t("nav.discover")} className={cn("flex items-center justify-center gap-4", className)}>
      {onUndo ? (
        <button
          type="button"
          onClick={onUndo}
          disabled={disabled}
          aria-label={t("actions.undo")}
          title={t("actions.undo")}
          className={cn(round, "size-11 border-champagne bg-card text-muted-foreground dark:border-border")}
        >
          <Undo2 className="size-5" aria-hidden />
        </button>
      ) : null}
      <button
        type="button"
        onClick={onPass}
        disabled={disabled}
        aria-label={t("actions.pass")}
        title={t("actions.pass")}
        className={cn(round, "size-16 border-champagne bg-card text-espresso dark:border-border dark:text-ivory")}
      >
        <X className="size-7" aria-hidden />
      </button>
      <button
        type="button"
        onClick={onSuper}
        disabled={disabled}
        aria-label={t("actions.super")}
        title={t("actions.super")}
        className={cn(round, "size-12 border-olive/40 bg-olive-700 text-cream dark:bg-champagne dark:text-night")}
      >
        <Star className="size-5" aria-hidden />
      </button>
      <button
        type="button"
        onClick={onLike}
        disabled={disabled}
        aria-label={t("actions.like")}
        title={t("actions.like")}
        className={cn(round, "size-16 border-transparent bg-primary text-primary-foreground")}
      >
        <Heart className="size-7" aria-hidden />
      </button>
    </div>
  );
}

export { ActionBar };
