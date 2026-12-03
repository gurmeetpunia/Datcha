import { Sparkles } from "lucide-react";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type ReplyChipsProps = {
  replies: string[];
  onPick: (reply: string) => void;
  className?: string;
};

/** Suggested first lines drawn from both profiles' prompts. Picking one fills the composer. */
function ReplyChips({ replies, onPick, className }: ReplyChipsProps) {
  if (replies.length === 0) return null;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <p className="flex items-center gap-1.5 px-1 text-xs font-semibold text-muted-foreground">
        <Sparkles className="size-3.5" aria-hidden />
        {t("chat.suggestedReplies")}
      </p>
      <ul className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {replies.map((reply) => (
          <li key={reply} className="shrink-0">
            <button
              type="button"
              onClick={() => onPick(reply)}
              className="min-h-11 max-w-72 truncate rounded-full border border-terracotta/50 bg-card px-4 text-left text-sm text-foreground outline-none hover:bg-peach/40 focus-visible:ring-3 focus-visible:ring-ring/40 dark:hover:bg-night-raised"
            >
              {reply}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export { ReplyChips };
