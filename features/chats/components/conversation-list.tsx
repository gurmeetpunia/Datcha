"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ConversationRow } from "@/components/ui/conversation-row";
import { conversationTime } from "@/lib/dates";
import { createClient } from "@/lib/supabase/client";
import type { Conversation } from "../types";

/**
 * The chat list. New messages, reads and matches arrive over Realtime (RLS keeps them to your own
 * chats) and re-render the list from the server, debounced so a burst is one refresh.
 */
export function ConversationList({ conversations, userId }: { conversations: Conversation[]; userId: string }) {
  const router = useRouter();

  React.useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refreshSoon = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 400);
    };
    const channel = supabase
      .channel(`chats:${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, refreshSoon)
      .on("postgres_changes", { event: "*", schema: "public", table: "matches" }, refreshSoon)
      .subscribe();
    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [router, userId]);

  return (
    <ul className="flex flex-col gap-1">
      {conversations.map((c) => {
        const photo = c.other.photos[0];
        return (
          <li key={c.matchId}>
            <ConversationRow
              href={`/chats/${c.matchId}`}
              name={c.other.firstName}
              photo={{ src: photo?.src ?? "/icon.svg", alt: "" }}
              preview={c.preview}
              time={conversationTime(c.at)}
              unread={c.unread}
              isNewMatch={c.isNew}
            />
          </li>
        );
      })}
    </ul>
  );
}
