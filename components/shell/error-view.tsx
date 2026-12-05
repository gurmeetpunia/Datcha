"use client";

import * as React from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { t } from "@/lib/i18n";

/**
 * Fallback for a route segment that threw. Server errors arrive with a generic message and a
 * digest (matching the server log); we show only the digest, never the message.
 */
export function ErrorView({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null;
  const [pending, startTransition] = React.useTransition();

  React.useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16" role="alert">
      <EmptyState
        titleAs="h1"
        title={t("status.errorTitle")}
        body={t("status.errorBody")}
        action={
          <div className="flex flex-col items-center gap-3">
            <div className="flex flex-wrap justify-center gap-3">
              <Button disabled={pending} onClick={() => startTransition(() => retry())}>
                <RotateCcw aria-hidden />
                {t("status.retry")}
              </Button>
              <Button asChild variant="outline">
                <Link href="/">{t("status.home")}</Link>
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">{t("status.offlineHint")}</p>
            {digest ? <p className="text-xs text-muted-foreground">{t("status.reference", { digest })}</p> : null}
          </div>
        }
      />
    </div>
  );
}
