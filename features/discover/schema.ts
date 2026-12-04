import { z } from "zod";
import { product } from "@/config/product";
import { t } from "@/lib/i18n";

/** A postcard note: optional, trimmed, at most `noteMaxLength` characters. */
export const postcardNoteSchema = z
  .string()
  .trim()
  .max(product.postcard.noteMaxLength, {
    message: t("postcard.tooLong", { max: product.postcard.noteMaxLength }),
  });

/** A liked photo (uuid) or prompt (catalogue id). */
export const likedItemSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("photo"), id: z.uuid() }),
  z.object({ type: z.literal("prompt"), id: z.string().regex(/^\d{1,5}$/) }),
]);

/** One swipe. A pass carries nothing else; a like or super may carry an item and a note. */
export const swipeSchema = z
  .object({
    targetId: z.uuid(),
    kind: z.enum(["like", "super", "pass"]),
    likedItem: likedItemSchema.nullable(),
    note: postcardNoteSchema,
  })
  .refine((s) => s.kind !== "pass" || (s.likedItem === null && s.note === ""), {
    message: "A pass has no liked item or note",
  });

export type SwipeInput = z.input<typeof swipeSchema>;
