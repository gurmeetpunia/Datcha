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

export const likedItemSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("photo"), id: z.string().uuid() }),
  z.object({ type: z.literal("prompt"), id: z.string().uuid() }),
]);

export const postcardSchema = z.object({
  targetId: z.string().uuid(),
  kind: z.enum(["like", "super"]),
  likedItem: likedItemSchema.nullable(),
  note: postcardNoteSchema,
});

export type PostcardInput = z.infer<typeof postcardSchema>;
