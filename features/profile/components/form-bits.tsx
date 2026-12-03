"use client";

import * as React from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import type { ActionState } from "@/lib/action-state";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type FormMode = "onboarding" | "edit";

export function errorId(name: string) {
  return `${name}-error`;
}

/** Label + control + hint + error, wired with aria-describedby. */
export function Field({
  name,
  label,
  hint,
  errors,
  children,
  as = "div",
  className,
}: {
  name: string;
  label: string;
  hint?: string;
  errors?: string[];
  children: React.ReactNode;
  /** Use "fieldset" for groups of radios/checkboxes. */
  as?: "div" | "fieldset";
  className?: string;
}) {
  const hintId = `${name}-hint`;
  const Wrapper = as;
  return (
    <Wrapper className={cn("flex min-w-0 flex-col gap-2 border-0 p-0", className)}>
      {as === "fieldset" ? (
        <legend className="mb-2 text-sm font-semibold">{label}</legend>
      ) : (
        <Label htmlFor={name} className="font-semibold">
          {label}
        </Label>
      )}
      {children}
      {hint ? (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {errors?.length ? (
        <p id={errorId(name)} role="alert" className="text-sm text-destructive">
          {errors[0]}
        </p>
      ) : null}
    </Wrapper>
  );
}

export function describedBy(name: string, hasHint: boolean, errors?: string[]) {
  const ids = [hasHint ? `${name}-hint` : null, errors?.length ? errorId(name) : null].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className="min-w-40">
      {pending ? t("onboarding.saving") : label}
    </Button>
  );
}

/** Bottom row of every profile form: Back + Next in onboarding, Save when editing. */
export function SubmitRow({ mode, backHref, state }: { mode: FormMode; backHref?: string; state: ActionState }) {
  return (
    <div className="flex flex-col gap-3">
      {!state.ok && state.message ? (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      ) : null}
      <div className="flex items-center justify-between gap-3">
        {mode === "onboarding" && backHref ? (
          <Link href={backHref} className="rounded-full px-2 py-3 font-medium text-strong underline-offset-4 hover:underline">
            {t("onboarding.back")}
          </Link>
        ) : (
          <span />
        )}
        <SubmitButton label={mode === "onboarding" ? t("onboarding.next") : t("actions.save")} />
      </div>
    </div>
  );
}

/** In edit mode, toast + close the sheet once an action reports success. */
export function useSavedEffect(state: ActionState, mode: FormMode, onSaved?: () => void) {
  const last = React.useRef(state);
  React.useEffect(() => {
    if (state === last.current) return;
    last.current = state;
    if (mode === "edit" && state.ok) {
      toast.success(state.message ?? t("profile.saved"));
      onSaved?.();
    }
  }, [state, mode, onSaved]);
}

export const selectClass =
  "h-12 w-full rounded-2xl border border-input bg-card px-4 text-base text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 aria-invalid:border-destructive";

/** A big radio "card" for single-choice questions. */
export function ChoiceCard({
  name,
  value,
  label,
  description,
  defaultChecked,
  type = "radio",
}: {
  name: string;
  value: string;
  label: string;
  description?: string;
  defaultChecked?: boolean;
  type?: "radio" | "checkbox";
}) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border border-champagne bg-card px-4 py-3 transition-colors duration-200 has-checked:border-burgundy has-checked:bg-peach/30 has-focus-visible:ring-3 has-focus-visible:ring-ring/40 dark:border-border dark:has-checked:border-peach dark:has-checked:bg-night-raised">
      <input
        type={type}
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        className="size-5 shrink-0 accent-burgundy dark:accent-peach"
      />
      <span className="flex flex-col">
        <span className="font-medium">{label}</span>
        {description ? <span className="text-sm text-muted-foreground">{description}</span> : null}
      </span>
    </label>
  );
}

/** Field value after a failed submit (echoed by the action), else the saved value. */
export function valueOf(state: ActionState, key: string, fallback: string | null | undefined): string {
  const v = state.values?.[key];
  return typeof v === "string" ? v : (fallback ?? "");
}

export function listOf(state: ActionState, key: string, fallback: string[]): string[] {
  if (!state.values) return fallback;
  const v = state.values[key];
  return Array.isArray(v) ? v : typeof v === "string" ? [v] : [];
}
