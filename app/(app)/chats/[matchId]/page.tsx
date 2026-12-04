import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Skeleton } from "@/components/ui/skeleton";
import { ChatThread } from "@/features/chats/components/chat-thread";
import { getThread } from "@/features/chats/queries";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t("pages.chat.title") };

export default function ChatThreadPage({ params }: PageProps<"/chats/[matchId]">) {
  return (
    <Suspense fallback={<ThreadSkeleton />}>
      <Thread params={params} />
    </Suspense>
  );
}

async function Thread({ params }: { params: PageProps<"/chats/[matchId]">["params"] }) {
  const { matchId } = await params;
  if (!z.uuid().safeParse(matchId).success) notFound();
  const thread = await getThread(matchId);
  if (!thread) notFound();
  // Keyed so moving between chats starts each thread fresh.
  return <ChatThread key={thread.matchId} thread={thread} />;
}

function ThreadSkeleton() {
  return (
    <div
      className="mx-auto flex h-[calc(100dvh-4rem-env(safe-area-inset-bottom))] w-full max-w-3xl flex-col lg:h-dvh"
      role="status"
      aria-label={t("shell.loading")}
    >
      <div className="flex items-center gap-3 border-b border-champagne px-3 py-3 dark:border-border">
        <Skeleton className="size-11 rounded-full" />
        <Skeleton className="size-11 rounded-full" />
        <Skeleton className="h-6 w-32" />
      </div>
      <div className="flex flex-1 flex-col justify-end gap-3 px-4 py-4">
        <Skeleton className="h-12 w-2/3 rounded-3xl" />
        <Skeleton className="ml-auto h-12 w-1/2 rounded-3xl" />
        <Skeleton className="h-12 w-3/5 rounded-3xl" />
      </div>
      <div className="border-t border-champagne px-4 py-3 dark:border-border">
        <Skeleton className="h-12 w-full rounded-full" />
      </div>
    </div>
  );
}
