import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

/**
 * Pills by default. Every size keeps a ≥44px touch target.
 * `primary` uses terracotta-700 (5:1 with cream text) for AA; see DECISIONS.md.
 */
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-transparent font-medium whitespace-nowrap transition-[background-color,color,border-color,transform,box-shadow] duration-200 ease-(--ease-soft) outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/40 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground shadow-warm-sm hover:bg-primary/90",
        strong: "bg-burgundy text-cream hover:bg-burgundy/90 dark:bg-peach dark:text-night dark:hover:bg-peach/90",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/90",
        outline: "border-champagne bg-card text-foreground hover:bg-muted dark:border-border",
        ghost: "text-foreground hover:bg-muted",
        destructive: "bg-destructive text-cream hover:bg-destructive/90 dark:text-night",
        link: "rounded-md px-0 text-strong underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-11 px-4 text-sm",
        md: "h-12 px-6 text-[15px]",
        lg: "h-14 px-8 text-base",
        icon: "size-11",
        "icon-lg": "size-14 [&_svg:not([class*='size-'])]:size-6",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

function Button({ className, variant, size, asChild = false, type, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...(asChild ? {} : { type: type ?? "button" })}
      {...props}
    />
  );
}

export { Button, buttonVariants };
export type { ButtonProps };
