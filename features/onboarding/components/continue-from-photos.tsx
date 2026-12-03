"use client";

import * as React from "react";
import { continueFromPhotos } from "@/features/onboarding/actions";
import { SubmitRow } from "@/features/profile/components/form-bits";
import { initialActionState } from "@/lib/action-state";

/** Photos save as they upload; this just moves on once the minimum is met. */
export function ContinueFromPhotos() {
  const [state, action] = React.useActionState(continueFromPhotos, initialActionState);
  return (
    <form action={action}>
      <SubmitRow mode="onboarding" backHref="/onboarding/interests" state={state} />
    </form>
  );
}
