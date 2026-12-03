import * as React from "react";
import { cn } from "@/lib/utils";

const chipBase =
  "inline-flex items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors duration-200";

type ChipProps = {
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
};

/** Static chip for display (interests, intention, city). */
function Chip({ children, icon, className }: ChipProps) {
  return (
    <span
      data-slot="chip"
      className={cn(chipBase, "h-8 border-champagne bg-champagne/40 text-foreground dark:border-border dark:bg-night-raised", className)}
    >
      {icon}
      {children}
    </span>
  );
}

type ToggleChipProps = Omit<React.ComponentProps<"button">, "onChange"> & {
  selected: boolean;
  icon?: React.ReactNode;
};

/** Selectable chip (onboarding interests, filters). A real toggle button with aria-pressed. */
function ToggleChip({ selected, icon, className, children, ...props }: ToggleChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      data-slot="toggle-chip"
      className={cn(
        chipBase,
        "min-h-11 outline-none focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-50",
        selected
          ? "border-burgundy bg-burgundy text-cream dark:border-peach dark:bg-peach dark:text-night"
          : "border-champagne bg-card text-foreground hover:bg-champagne/40 dark:border-border",
        className,
      )}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}

export { Chip, ToggleChip };
