import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { PendingPage } from "@/components/shell/pending-page";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("pages.chat.title") };

/** The match moment's "Send a message" lands here. The thread itself is built in Phase 5. */
export default function ChatThreadPage() {
  return <PendingPage title={t("pages.chat.title")} phase={5} icon={MessageCircle} />;
}
