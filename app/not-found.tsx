import type { Metadata } from "next";
import { NotFoundView } from "@/components/shell/not-found-view";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("status.notFoundTitle") };

// Unmatched URLs: no layout below the root, so this page brings its own landmark.
export default function NotFound() {
  return (
    <main id="main" className="flex min-h-dvh flex-col">
      <NotFoundView />
    </main>
  );
}
