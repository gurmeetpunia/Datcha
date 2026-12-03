import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-display text-3xl font-semibold italic tracking-tight text-strong", className)}>
      {t("brand.name")}
    </span>
  );
}
