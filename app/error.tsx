"use client";

import { ErrorView } from "@/components/shell/error-view";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main id="main" className="flex min-h-dvh flex-col">
      <ErrorView error={error} retry={retry} />
    </main>
  );
}
