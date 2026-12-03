import type { LucideIcon } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { t } from "@/lib/i18n";

/**
 * Honest placeholder for a screen whose data arrives in a later phase.
 * It never renders fake profiles or fake conversations.
 */
export function PendingPage({ title, phase, icon }: { title: string; phase: number; icon: LucideIcon }) {
  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-8 lg:py-12">
      <h1 className="font-display text-5xl font-semibold text-strong">{title}</h1>
      <EmptyState
        className="mt-8"
        icon={icon}
        title={t("shell.phasePending", { phase })}
        body={t("shell.phasePendingBody")}
      />
    </div>
  );
}
