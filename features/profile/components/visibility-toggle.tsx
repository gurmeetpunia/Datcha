"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "@/components/ui/toast";
import { setVisibility } from "@/features/profile/actions";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Visibility = "visible" | "paused";

/** Visible / Paused switch. A radio group, so it works with arrow keys and screen readers. */
export function VisibilityToggle({ value }: { value: Visibility }) {
  const [current, setCurrent] = React.useState<Visibility>(value);
  const [pending, startTransition] = React.useTransition();

  function choose(next: Visibility) {
    if (next === current) return;
    const previous = current;
    setCurrent(next);
    startTransition(async () => {
      const result = await setVisibility(next);
      if (!result.ok) {
        setCurrent(previous);
        toast.error(result.message ?? t("errors.saveFailed"));
      }
    });
  }

  const options: { value: Visibility; icon: typeof Eye; title: string; body: string }[] = [
    { value: "visible", icon: Eye, title: t("profile.visibility.visible"), body: t("profile.visibility.visibleBody") },
    { value: "paused", icon: EyeOff, title: t("profile.visibility.paused"), body: t("profile.visibility.pausedBody") },
  ];

  return (
    <fieldset className="flex flex-col gap-2" aria-busy={pending}>
      <legend className="mb-2 text-sm font-semibold">{t("profile.visibility.title")}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex min-h-12 cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 transition-colors duration-200 has-focus-visible:ring-3 has-focus-visible:ring-ring/40",
              current === option.value
                ? "border-burgundy bg-peach/30 dark:border-peach dark:bg-night-raised"
                : "border-champagne bg-card dark:border-border",
            )}
          >
            <input
              type="radio"
              name="visibility"
              value={option.value}
              checked={current === option.value}
              onChange={() => choose(option.value)}
              className="sr-only"
            />
            <option.icon className="mt-0.5 size-5 shrink-0 text-strong" aria-hidden />
            <span className="flex flex-col">
              <span className="font-medium">{option.title}</span>
              <span className="text-sm text-muted-foreground">{option.body}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
