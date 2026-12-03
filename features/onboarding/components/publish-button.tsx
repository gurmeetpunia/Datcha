"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { completeOnboarding } from "@/features/profile/actions";
import { initialActionState } from "@/lib/action-state";
import { t } from "@/lib/i18n";

export function PublishButton() {
  const [state, action, pending] = React.useActionState(completeOnboarding, initialActionState);
  return (
    <form action={action} className="flex flex-col gap-3">
      {!state.ok && state.message ? (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? t("onboarding.saving") : t("onboarding.preview.publish")}
      </Button>
    </form>
  );
}
