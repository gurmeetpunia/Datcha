import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn("animate-pulse rounded-2xl bg-champagne/50 dark:bg-night-raised", className)}
      {...props}
    />
  );
}

export { Skeleton };
