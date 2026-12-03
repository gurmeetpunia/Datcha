import type { Metadata } from "next";
import { Settings } from "lucide-react";
import { PendingPage } from "@/components/shell/pending-page";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("pages.settings.title") };

export default function Page() {
  return <PendingPage title={t("pages.settings.title")} phase={6} icon={Settings} />;
}
