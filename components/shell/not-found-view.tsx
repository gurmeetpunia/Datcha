import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { t } from "@/lib/i18n";

export function NotFoundView() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      <EmptyState
        titleAs="h1"
        icon={Compass}
        title={t("status.notFoundTitle")}
        body={t("status.notFoundBody")}
        aside="404"
        action={
          <Button asChild>
            <Link href="/">{t("status.home")}</Link>
          </Button>
        }
      />
    </div>
  );
}
