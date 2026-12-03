import type { Metadata } from "next";
import { User } from "lucide-react";
import { PendingPage } from "@/components/shell/pending-page";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("pages.me.title") };

export default function Page() {
  return <PendingPage title={t("pages.me.title")} phase={2} icon={User} />;
}
