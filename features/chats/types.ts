import type { ProfilePhoto, PublicProfile } from "@/types/domain";

export type MessageKind = "text" | "image" | "poll" | "system";

/** One message as the thread renders it. Mapped from `messages` + reactions + poll votes. */
export type ChatMessage = {
  id: string;
  /** null for the icebreaker poll and for people who deleted their account */
  senderId: string | null;
  kind: MessageKind;
  body: string | null;
  /** chat-media path, kept so the sender can remove the file when deleting */
  mediaPath: string | null;
  /** Signed URL for an image (or a local preview while it uploads) */
  imageUrl: string | null;
  pollOptions: string[] | null;
  replyToId: string | null;
  createdAt: string;
  readAt: string | null;
  deleted: boolean;
  reactions: { userId: string; emoji: string }[];
  votes: { userId: string; optionIndex: number }[];
  /** Client-only: sent optimistically, not yet confirmed by the database */
  pending?: boolean;
};

export type ChatPerson = { id: string; name: string; photo: ProfilePhoto | null };

export type Thread = {
  matchId: string;
  matchedAt: string;
  me: ChatPerson;
  other: ChatPerson & { profile: PublicProfile };
  /** Oldest first */
  messages: ChatMessage[];
  hasEarlier: boolean;
  /** Suggested first lines; empty once you've said something */
  replyChips: string[];
};

export type Conversation = {
  matchId: string;
  other: PublicProfile;
  /** Last activity (last message, or when you matched) */
  at: string;
  preview: string;
  unread: number;
  isNew: boolean;
};
