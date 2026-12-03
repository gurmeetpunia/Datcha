import { Suspense } from "react";
import { redirect } from "next/navigation";
import { FormSkeleton } from "@/features/onboarding/components/step-frame";
import { firstIncompleteStep } from "@/features/onboarding/queries";
import { stepPath } from "@/features/onboarding/steps";
import { getMyProfile } from "@/features/profile/queries";

/** /onboarding resumes wherever the user left off. */
export default function Page() {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <Resume />
    </Suspense>
  );
}

async function Resume(): Promise<null> {
  const me = await getMyProfile();
  redirect(stepPath(firstIncompleteStep(me)));
}
