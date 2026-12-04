import type { Metadata } from "next";
import { Suspense } from "react";
import { MessageCircle } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ConversationList } from "@/features/chats/components/conversation-list";
import { getConversations } from "@/features/chats/queries";
import { requireUser } from "@/lib/auth";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("pages.chats.title") };

export default function ChatsPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8 sm:px-5 lg:py-12">
      <h1 className="font-display text-5xl font-semibold text-strong">{t("pages.chats.title")}</h1>
      <Suspense fallback={<ChatsSkeleton />}>
        <Chats />
      </Suspense>
    </div>
  );
}

async function Chats() {
  const [user, conversations] = await Promise.all([requireUser(), getConversations()]);
  if (conversations.length === 0) {
    return <EmptyState icon={MessageCircle} title={t("empty.chatsTitle")} body={t("empty.chatsBody")} />;
  }
  return <ConversationList conversations={conversations} userId={user.id} />;
}

function ChatsSkeleton() {
  return (
    <div className="flex flex-col gap-1" role="status" aria-label={t("shell.loading")}>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex min-h-18 items-center gap-3 px-3 py-2.5">
          <Skeleton className="size-14 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-48" />
          </div>
        </div>
      ))}
    </div>
  );
}
