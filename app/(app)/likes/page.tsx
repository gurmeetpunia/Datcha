import type { Metadata } from "next";
import { Heart } from "lucide-react";
import { PendingPage } from "@/components/shell/pending-page";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("pages.likes.title") };

export default function Page() {
  return <PendingPage title={t("pages.likes.title")} phase={4} icon={Heart} />;
}
