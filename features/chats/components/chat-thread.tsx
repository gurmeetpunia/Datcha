"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { RealtimeChannel, RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import { ChatBubble } from "@/components/ui/chat-bubble";
import { EditionCard } from "@/components/ui/edition-card";
import { PollBubble } from "@/components/ui/poll-bubble";
import { ReplyChips } from "@/components/ui/reply-chips";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { product } from "@/config/product";
import { chatDay, chatDayLabel, chatTime } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { compressPhoto } from "@/lib/image-compress";
import { shouldSkipOptimization } from "@/lib/images";
import { createClient } from "@/lib/supabase/client";
import { ReportDialog } from "@/features/safety/components/report-dialog";
import { SafetyMenu } from "@/features/safety/components/safety-menu";
import { deleteMessage, loadEarlier, markRead, react, sendMessage, votePoll } from "../actions";
import type { ChatMessage, MessageKind, Thread } from "../types";
import { MessageComposer } from "./message-composer";
import { MessageMenu } from "./message-menu";

type MessageRow = {
  id: string;
  match_id: string;
  sender: string | null;
  kind: MessageKind;
  body: string | null;
  media_path: string | null;
  poll_options: string[] | null;
  reply_to: string | null;
  created_at: string;
  read_at: string | null;
  deleted_at: string | null;
};

function fromRow(row: MessageRow): ChatMessage {
  const deleted = row.deleted_at !== null;
  return {
    id: row.id,
    senderId: row.sender,
    kind: row.kind,
    body: deleted ? null : row.body,
    mediaPath: deleted ? null : row.media_path,
    imageUrl: null,
    pollOptions: deleted ? null : row.poll_options,
    replyToId: row.reply_to,
    createdAt: row.created_at,
    readAt: row.read_at,
    deleted,
    reactions: [],
    votes: [],
  };
}

const byTime = (a: ChatMessage, b: ChatMessage) => a.createdAt.localeCompare(b.createdAt);

/** Within this distance of the bottom, new messages keep the view pinned to the latest. */
const PIN_THRESHOLD_PX = 120;

export function ChatThread({ thread }: { thread: Thread }) {
  const { matchId, me, other } = thread;
  const supabase = React.useMemo(() => createClient(), []);

  const [messages, setMessages] = React.useState(thread.messages);
  const [hasEarlier, setHasEarlier] = React.useState(thread.hasEarlier);
  const [loadingEarlier, setLoadingEarlier] = React.useState(false);
  const [draft, setDraft] = React.useState("");
  const [replyTo, setReplyTo] = React.useState<ChatMessage | null>(null);
  const [chips, setChips] = React.useState(thread.replyChips);
  const [online, setOnline] = React.useState(false);
  const [typing, setTyping] = React.useState(false);
  const [announcement, setAnnouncement] = React.useState("");
  const [profileOpen, setProfileOpen] = React.useState(false);
  const [reportingMessage, setReportingMessage] = React.useState<string | null>(null);
  const router = useRouter();

  const listRef = React.useRef<HTMLDivElement>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const channelRef = React.useRef<RealtimeChannel | null>(null);
  const pinned = React.useRef(true);
  const restoreFrom = React.useRef<number | null>(null);
  const lastTypingSent = React.useRef(0);
  const typingTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const readTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const previews = React.useRef<string[]>([]);

  // ── State helpers ─────────────────────────────────────────────────────────
  const upsert = React.useCallback((incoming: ChatMessage) => {
    setMessages((prev) => {
      const index = prev.findIndex((m) => m.id === incoming.id);
      if (index === -1) return [...prev, incoming].sort(byTime);
      const old = prev[index]!;
      const merged: ChatMessage = {
        ...old,
        ...incoming,
        imageUrl: incoming.deleted ? null : (incoming.imageUrl ?? old.imageUrl),
        reactions: old.reactions,
        votes: old.votes,
        pending: false,
      };
      const next = [...prev];
      next[index] = merged;
      return next.sort(byTime);
    });
  }, []);

  const patch = React.useCallback((id: string, change: (m: ChatMessage) => ChatMessage) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? change(m) : m)));
  }, []);

  const remove = React.useCallback((id: string) => setMessages((prev) => prev.filter((m) => m.id !== id)), []);

  const signImage = React.useCallback(
    async (id: string, path: string) => {
      const { data } = await supabase.storage.from("chat-media").createSignedUrl(path, product.chat.mediaUrlTtlSeconds);
      if (data?.signedUrl) patch(id, (m) => (m.imageUrl && !m.imageUrl.startsWith("blob:") ? m : { ...m, imageUrl: data.signedUrl }));
    },
    [patch, supabase],
  );

  /** Re-reads one message's reactions and votes after a Realtime change. */
  const refreshMeta = React.useCallback(
    async (id: string) => {
      const [{ data: reactions }, { data: votes }] = await Promise.all([
        supabase.from("message_reactions").select("user_id, emoji").eq("message_id", id),
        supabase.from("poll_votes").select("user_id, option_index").eq("message_id", id),
      ]);
      patch(id, (m) => ({
        ...m,
        reactions: (reactions ?? []).map((r) => ({ userId: r.user_id, emoji: r.emoji })),
        votes: (votes ?? []).map((v) => ({ userId: v.user_id, optionIndex: v.option_index })),
      }));
    },
    [patch, supabase],
  );

  // Reads are marked while the thread is on screen, batched.
  const readSoon = React.useCallback(() => {
    clearTimeout(readTimer.current);
    readTimer.current = setTimeout(() => {
      if (document.visibilityState === "visible") void markRead(matchId);
    }, 300);
  }, [matchId]);

  // ── Realtime ──────────────────────────────────────────────────────────────
  const onMessageRow = React.useEffectEvent((row: MessageRow, isInsert: boolean) => {
    const message = fromRow(row);
    // An update (read receipt, deletion) only changes a message already on screen. Opening a
    // long chat marks every unread message read, and those older ones belong to earlier pages.
    if (!isInsert && !messages.some((m) => m.id === message.id)) return;
    upsert(message);
    if (message.kind === "image" && message.mediaPath) void signImage(message.id, message.mediaPath);
    if (isInsert && message.senderId === other.id) {
      setTyping(false);
      setAnnouncement(t("chat.newMessage", { name: other.name }));
      readSoon();
    }
  });

  const onMetaChange = React.useEffectEvent((messageId: string | undefined) => {
    if (messageId && messages.some((m) => m.id === messageId)) void refreshMeta(messageId);
  });

  React.useEffect(() => {
    const channel = supabase.channel(`match:${matchId}`, {
      config: { private: true, presence: { key: me.id }, broadcast: { self: false } },
    });
    const metaId = (payload: RealtimePostgresChangesPayload<{ message_id?: string }>) =>
      ("message_id" in payload.new ? payload.new.message_id : undefined) ??
      ("message_id" in payload.old ? payload.old.message_id : undefined);

    channel
      .on<MessageRow>(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `match_id=eq.${matchId}` },
        (payload) => onMessageRow(payload.new, true),
      )
      .on<MessageRow>(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "messages", filter: `match_id=eq.${matchId}` },
        (payload) => onMessageRow(payload.new, false),
      )
      .on<{ message_id?: string }>("postgres_changes", { event: "*", schema: "public", table: "message_reactions" }, (p) =>
        onMetaChange(metaId(p)),
      )
      .on<{ message_id?: string }>("postgres_changes", { event: "*", schema: "public", table: "poll_votes" }, (p) =>
        onMetaChange(metaId(p)),
      )
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        // Only the other person: your own second tab broadcasts too.
        if ((payload as { userId?: string } | undefined)?.userId !== other.id) return;
        setTyping(true);
        clearTimeout(typingTimer.current);
        typingTimer.current = setTimeout(() => setTyping(false), product.chat.typingTimeoutMs);
      })
      .on("presence", { event: "sync" }, () => setOnline(other.id in channel.presenceState()));

    channelRef.current = channel;
    void supabase.realtime.setAuth().then(() =>
      channel.subscribe((status) => {
        if (status === "SUBSCRIBED") void channel.track({ at: new Date().toISOString() });
        else if (status === "CHANNEL_ERROR") console.warn("chat channel unavailable", matchId);
      }),
    );

    return () => {
      channelRef.current = null;
      clearTimeout(typingTimer.current);
      void supabase.removeChannel(channel);
    };
  }, [matchId, me.id, other.id, supabase]);

  // Opening the chat reads it (and clears the match's "New" badge); so does coming back to the tab.
  React.useEffect(() => {
    readSoon();
    const onVisible = () => {
      if (document.visibilityState === "visible") readSoon();
    };
    document.addEventListener("visibilitychange", onVisible);
    const urls = previews.current;
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      clearTimeout(readTimer.current);
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, [readSoon]);

  // ── Scrolling ─────────────────────────────────────────────────────────────
  React.useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    if (restoreFrom.current !== null) {
      // Earlier messages were prepended: keep the same message under the reader's eye.
      el.scrollTop += el.scrollHeight - restoreFrom.current;
      restoreFrom.current = null;
    } else if (pinned.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, typing]);

  function onScroll() {
    const el = listRef.current;
    if (el) pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < PIN_THRESHOLD_PX;
  }

  async function showEarlier() {
    const first = messages[0];
    if (!first || loadingEarlier) return;
    setLoadingEarlier(true);
    const result = await loadEarlier({ matchId, before: first.createdAt });
    setLoadingEarlier(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    restoreFrom.current = listRef.current?.scrollHeight ?? null;
    setHasEarlier(result.hasEarlier);
    setMessages((prev) => {
      const known = new Set(prev.map((m) => m.id));
      return [...result.messages.filter((m) => !known.has(m.id)), ...prev].sort(byTime);
    });
  }

  // ── Sending ───────────────────────────────────────────────────────────────
  function draftMessage(kind: "text" | "image", fields: Partial<ChatMessage>): ChatMessage {
    return {
      id: crypto.randomUUID(),
      senderId: me.id,
      kind,
      body: null,
      mediaPath: null,
      imageUrl: null,
      pollOptions: null,
      replyToId: replyTo?.id ?? null,
      createdAt: new Date().toISOString(),
      readAt: null,
      deleted: false,
      reactions: [],
      votes: [],
      pending: true,
      ...fields,
    };
  }

  function afterSend() {
    setReplyTo(null);
    setChips([]);
    pinned.current = true;
  }

  async function sendText() {
    const body = draft.trim();
    if (!body) return;
    const message = draftMessage("text", { body });
    upsert(message);
    setDraft("");
    afterSend();
    textareaRef.current?.focus();
    const result = await sendMessage({ kind: "text", id: message.id, matchId, body, replyTo: message.replyToId });
    if (!result.ok) {
      remove(message.id);
      setDraft((current) => current || body);
      toast.error(result.message);
      return;
    }
    patch(message.id, (m) => ({ ...m, pending: false }));
  }

  async function sendPhoto(file: File) {
    const compressed = await compressPhoto(file);
    if (!compressed.ok) {
      toast.error(t("errors.imageFailed"));
      return;
    }
    const preview = URL.createObjectURL(compressed.blob);
    previews.current.push(preview);
    const draftImage = draftMessage("image", {});
    const path = `${matchId}/${draftImage.id}.webp`;
    const message = { ...draftImage, mediaPath: path, imageUrl: preview };
    upsert(message);
    afterSend();

    const { error } = await supabase.storage
      .from("chat-media")
      .upload(path, compressed.blob, { contentType: "image/webp", upsert: false });
    if (error) {
      remove(message.id);
      toast.error(t("errors.imageFailed"));
      return;
    }
    const result = await sendMessage({ kind: "image", id: message.id, matchId, mediaPath: path, replyTo: message.replyToId });
    if (!result.ok) {
      remove(message.id);
      toast.error(result.message);
      return;
    }
    patch(message.id, (m) => ({ ...m, pending: false }));
  }

  function onDraftChange(value: string) {
    setDraft(value);
    const now = Date.now();
    if (value && channelRef.current && now - lastTypingSent.current > product.chat.typingThrottleMs) {
      lastTypingSent.current = now;
      void channelRef.current.send({ type: "broadcast", event: "typing", payload: { userId: me.id } });
    }
  }

  // ── Message actions ───────────────────────────────────────────────────────
  async function vote(message: ChatMessage, optionIndex: number) {
    patch(message.id, (m) => ({ ...m, votes: [...m.votes.filter((v) => v.userId !== me.id), { userId: me.id, optionIndex }] }));
    const result = await votePoll({ messageId: message.id, optionIndex });
    if (!result.ok) {
      toast.error(result.message);
      void refreshMeta(message.id);
    }
  }

  async function setReaction(message: ChatMessage, emoji: string | null) {
    patch(message.id, (m) => ({
      ...m,
      reactions: [...m.reactions.filter((r) => r.userId !== me.id), ...(emoji ? [{ userId: me.id, emoji }] : [])],
    }));
    const result = await react({ messageId: message.id, emoji });
    if (!result.ok) {
      toast.error(result.message);
      void refreshMeta(message.id);
    }
  }

  async function deleteForEveryone(message: ChatMessage) {
    const before = message;
    patch(message.id, (m) => ({ ...m, deleted: true, body: null, imageUrl: null, mediaPath: null }));
    const result = await deleteMessage(message.id);
    if (!result.ok) {
      toast.error(result.message);
      upsert(before);
    }
  }

  function startReply(message: ChatMessage) {
    setReplyTo(message);
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  // ── Rendering ─────────────────────────────────────────────────────────────
  const byId = React.useMemo(() => new Map(messages.map((m) => [m.id, m])), [messages]);
  const nameOf = (senderId: string | null) => (senderId === me.id ? t("chat.you") : other.name);
  const summary = (m: ChatMessage | undefined) =>
    !m ? t("chat.earlierMessage") : m.deleted ? t("chat.messageDeleted") : m.kind === "image" ? t("chat.photo") : (m.body ?? "");

  // Your latest message that the other person has read carries the "Read" receipt.
  const lastReadMineId = [...messages].reverse().find((m) => m.senderId === me.id && m.readAt)?.id;

  const dayLabels = { today: t("chat.today"), yesterday: t("chat.yesterday") };

  return (
    <div className="mx-auto flex h-[calc(100dvh-4rem-env(safe-area-inset-bottom))] w-full max-w-3xl flex-col lg:h-dvh">
      <header className="flex items-center gap-3 border-b border-champagne px-3 py-2 dark:border-border">
        <Link
          href="/chats"
          aria-label={t("chat.back")}
          className="grid size-11 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <h1 className="sr-only">{other.name}</h1>
        <button
          type="button"
          onClick={() => setProfileOpen(true)}
          aria-label={t("likes.viewProfile", { name: other.name })}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-1 py-1 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          <span className="relative size-11 shrink-0">
            <Image
              src={other.photo?.src ?? "/icon.svg"}
              alt=""
              fill
              sizes="44px"
              unoptimized={shouldSkipOptimization(other.photo?.src ?? "/icon.svg")}
              className="rounded-full object-cover"
            />
            {online ? (
              <span aria-hidden className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-background bg-olive" />
            ) : null}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-display text-2xl leading-tight font-semibold text-strong">{other.name}</span>
            <span className="min-h-4 text-xs text-muted-foreground">
              {typing ? t("chat.typing", { name: other.name }) : online ? t("chat.online") : ""}
            </span>
          </span>
        </button>
        <SafetyMenu
          target={{ id: other.id, name: other.name, photos: other.profile.photos }}
          matchId={matchId}
          onDone={(outcome) => {
            // Blocking or unmatching closes the chat; a plain report leaves it open.
            if (outcome !== "reported") router.push("/chats");
          }}
        />
      </header>

      {other.profile.isSeed ? (
        <p className="border-b border-dashed border-champagne px-4 py-2 text-center text-xs text-muted-foreground dark:border-border">
          {t("chat.seedNotice", { name: other.name })}
        </p>
      ) : null}

      <div
        ref={listRef}
        onScroll={onScroll}
        className="flex flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-3 py-4 sm:px-5"
        aria-busy={loadingEarlier}
      >
        {hasEarlier ? (
          <button
            type="button"
            onClick={() => void showEarlier()}
            disabled={loadingEarlier}
            className="mx-auto min-h-11 rounded-full px-4 text-sm font-medium text-strong outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-50"
          >
            {t("chat.loadEarlier")}
          </button>
        ) : (
          <p className="mx-auto max-w-xs text-center text-xs text-muted-foreground">
            {t("chat.matchedOn", {
              name: other.name,
              date: chatDayLabel(chatDay(thread.matchedAt), dayLabels),
            })}
          </p>
        )}

        <ol className="flex flex-col gap-3" aria-label={t("chat.conversationWith", { name: other.name })}>
          {messages.map((m, index) => {
            const day = chatDay(m.createdAt);
            const previous = messages[index - 1];
            const separator =
              !previous || chatDay(previous.createdAt) !== day ? (
                <li className="my-2 text-center text-xs font-semibold tracking-wide text-muted-foreground">
                  {chatDayLabel(day, dayLabels)}
                </li>
              ) : null;

            if (m.kind === "poll" && m.pollOptions && !m.deleted) {
              const myVote = m.votes.find((v) => v.userId === me.id);
              return (
                <React.Fragment key={m.id}>
                  {separator}
                  <li>
                    <PollBubble
                      headingAs="h2"
                      question={m.body ?? ""}
                      options={m.pollOptions.map((label, index) => ({
                        id: String(index),
                        label,
                        votes: m.votes.filter((v) => v.optionIndex === index).length,
                      }))}
                      votedOptionId={myVote ? String(myVote.optionIndex) : null}
                      onVote={(id) => void vote(m, Number(id))}
                    />
                  </li>
                </React.Fragment>
              );
            }

            const mine = m.senderId === me.id;
            const counts = new Map<string, number>();
            for (const r of m.reactions) counts.set(r.emoji, (counts.get(r.emoji) ?? 0) + 1);
            const myReaction = m.reactions.find((r) => r.userId === me.id)?.emoji ?? null;
            const replied = m.replyToId ? byId.get(m.replyToId) : undefined;

            return (
              <React.Fragment key={m.id}>
                {separator}
                <li>
                  <ChatBubble
                    mine={mine}
                    body={m.body}
                    time={chatTime(m.createdAt)}
                    deleted={m.deleted}
                    image={m.kind === "image" && m.imageUrl ? { src: m.imageUrl, alt: t("chat.photoAlt", { name: nameOf(m.senderId) }) } : null}
                    replyTo={m.replyToId ? { name: nameOf(replied?.senderId ?? null), body: summary(replied) } : null}
                    reactions={[...counts].map(([emoji, count]) => ({ emoji, count }))}
                    status={mine ? (m.pending ? "sending" : m.id === lastReadMineId ? "read" : "sent") : undefined}
                    actions={
                      m.deleted || m.pending ? null : (
                        <MessageMenu
                          myReaction={myReaction}
                          canDelete={mine}
                          onReport={!mine && m.senderId ? () => setReportingMessage(m.id) : undefined}
                          onReact={(emoji) => void setReaction(m, emoji)}
                          onReply={() => startReply(m)}
                          onDelete={() => void deleteForEveryone(m)}
                        />
                      )
                    }
                  />
                </li>
              </React.Fragment>
            );
          })}
        </ol>

        {typing ? (
          <p className="flex items-center gap-1 px-2 text-sm text-muted-foreground" aria-hidden>
            <span className="inline-flex gap-1" aria-hidden>
              <span className="size-1.5 animate-bounce rounded-full bg-current [animation-delay:-0.3s]" />
              <span className="size-1.5 animate-bounce rounded-full bg-current [animation-delay:-0.15s]" />
              <span className="size-1.5 animate-bounce rounded-full bg-current" />
            </span>
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-3 border-t border-champagne px-3 pt-3 pb-3 sm:px-5 dark:border-border">
        {chips.length > 0 && !draft ? (
          <ReplyChips
            replies={chips}
            onPick={(reply) => {
              setDraft(reply);
              textareaRef.current?.focus();
            }}
          />
        ) : null}
        <MessageComposer
          name={other.name}
          draft={draft}
          onDraftChange={onDraftChange}
          replyTo={replyTo ? { name: nameOf(replyTo.senderId), body: summary(replyTo) } : null}
          onCancelReply={() => setReplyTo(null)}
          onSend={() => void sendText()}
          onPhoto={(file) => void sendPhoto(file)}
          textareaRef={textareaRef}
        />
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {typing ? t("chat.typing", { name: other.name }) : announcement}
      </p>

      <ReportDialog
        open={reportingMessage !== null}
        onOpenChange={(open) => (open ? undefined : setReportingMessage(null))}
        target={{ id: other.id, name: other.name, photos: other.profile.photos }}
        messageId={reportingMessage}
        onReported={(blocked) => {
          if (blocked) router.push("/chats");
        }}
      />

      <Sheet open={profileOpen} onOpenChange={setProfileOpen}>
        <SheetContent side="bottom" className="mx-auto max-h-[92dvh] w-full max-w-xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{other.name}</SheetTitle>
            <SheetDescription className="sr-only">{t("likes.viewProfile", { name: other.name })}</SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-6">
            <EditionCard profile={other.profile} />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
