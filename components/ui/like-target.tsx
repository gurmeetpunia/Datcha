import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";

type LikeTargetProps = {
  label: string;
  onLike: () => void;
  className?: string;
};

/** The small "like this" heart placed on every photo and prompt. Opens the PostcardComposer. */
function LikeTarget({ label, onLike, className }: LikeTargetProps) {
  return (
    <button
      type="button"
      onClick={onLike}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-11 items-center justify-center rounded-full border border-champagne bg-cream text-terracotta shadow-warm-sm transition-transform duration-200 ease-(--ease-soft) outline-none hover:scale-105 focus-visible:ring-3 focus-visible:ring-ring/40 active:scale-95 dark:border-border dark:bg-night-raised dark:text-terracotta-300",
        className,
      )}
    >
      <Heart className="size-5" aria-hidden />
    </button>
  );
}

export { LikeTarget };
