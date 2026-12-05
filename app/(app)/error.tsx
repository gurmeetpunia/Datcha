"use client";

import { ErrorView } from "@/components/shell/error-view";

// Inside the app shell, so the navigation stays usable when one screen fails.
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorView error={error} retry={retry} />;
}
