import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { PendingPage } from "@/components/shell/pending-page";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("pages.discover.title") };

export default function Page() {
  return <PendingPage title={t("pages.discover.title")} phase={4} icon={Sparkles} />;
}
