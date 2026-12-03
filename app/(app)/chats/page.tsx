import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { PendingPage } from "@/components/shell/pending-page";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("pages.chats.title") };

export default function Page() {
  return <PendingPage title={t("pages.chats.title")} phase={5} icon={MessageCircle} />;
}
