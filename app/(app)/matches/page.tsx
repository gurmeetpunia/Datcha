import type { Metadata } from "next";
import { Users } from "lucide-react";
import { PendingPage } from "@/components/shell/pending-page";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("pages.matches.title") };

export default function Page() {
  return <PendingPage title={t("pages.matches.title")} phase={4} icon={Users} />;
}
