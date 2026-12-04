import { z } from "zod";
import { product } from "@/config/product";

const mediaPath = z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/);

export const sendMessageSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("text"),
    id: z.uuid(),
    matchId: z.uuid(),
    body: z.string().trim().min(1).max(product.chat.messageMaxLength),
    replyTo: z.uuid().nullable(),
  }),
  z.object({
    kind: z.literal("image"),
    id: z.uuid(),
    matchId: z.uuid(),
    mediaPath,
    replyTo: z.uuid().nullable(),
  }),
]);
export type SendMessageInput = z.input<typeof sendMessageSchema>;

export const voteSchema = z.object({ messageId: z.uuid(), optionIndex: z.number().int().min(0).max(3) });

export const reactSchema = z.object({
  messageId: z.uuid(),
  /** null removes your reaction */
  emoji: z.enum(product.chat.reactions).nullable(),
});

export const messageIdSchema = z.uuid();

export const earlierSchema = z.object({ matchId: z.uuid(), before: z.iso.datetime({ offset: true }) });
