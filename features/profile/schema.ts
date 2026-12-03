import { z } from "zod";
import { CITIES, INTENTIONS, product } from "@/config/product";
import { ageFromBirthDate, isIsoDate } from "@/lib/dates";
import { t } from "@/lib/i18n";

export const GENDERS = ["woman", "man", "nonbinary"] as const;
export type Gender = (typeof GENDERS)[number];

export const VISIBILITIES = ["visible", "paused"] as const;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { message: t("errors.tooLong", { max }) })
    .transform((v) => (v.length === 0 ? null : v));

export const firstNameSchema = z
  .string()
  .trim()
  .min(1, { message: t("errors.nameRequired") })
  .max(40, { message: t("errors.tooLong", { max: 40 }) })
  .regex(/^[\p{L}][\p{L}\p{M} .'-]*$/u, { message: t("errors.nameLetters") });

/** YYYY-MM-DD, a real date, and 18+ in IST. The database CHECK enforces 18+ again. */
export const birthDateSchema = z
  .string()
  .trim()
  .refine(isIsoDate, { message: t("errors.dateInvalid") })
  .refine((v) => ageFromBirthDate(v) >= product.minAge, {
    message: t("errors.under18", { minAge: product.minAge }),
  })
  .refine((v) => ageFromBirthDate(v) <= 100, { message: t("errors.dateInvalid") });

export const genderSchema = z.enum(GENDERS, { message: t("errors.pickOne") });
export const citySchema = z.enum(CITIES, { message: t("errors.pickOne") });
export const intentionSchema = z.enum(INTENTIONS, { message: t("errors.pickOne") });

export const basicsSchema = z.object({
  firstName: firstNameSchema,
  birthDate: birthDateSchema,
});

export const identitySchema = z.object({
  gender: genderSchema,
  pronouns: optionalText(30),
  showMe: z.array(genderSchema).min(1, { message: t("errors.showMe") }).max(GENDERS.length),
});

export const placeSchema = z.object({
  city: citySchema,
  intention: intentionSchema,
});

export const interestsSchema = z.object({
  interestIds: z
    .array(z.coerce.number().int().positive())
    .min(product.profile.interests.min, {
      message: t("errors.interestsRange", { min: product.profile.interests.min, max: product.profile.interests.max }),
    })
    .max(product.profile.interests.max, {
      message: t("errors.interestsRange", { min: product.profile.interests.min, max: product.profile.interests.max }),
    })
    .refine((ids) => new Set(ids).size === ids.length),
});

export const promptAnswerSchema = z.object({
  promptId: z.coerce.number().int().positive({ message: t("errors.pickPrompt") }),
  answer: z
    .string()
    .trim()
    .min(1, { message: t("errors.answerRequired") })
    .max(product.profile.promptAnswerMaxLength, {
      message: t("errors.tooLong", { max: product.profile.promptAnswerMaxLength }),
    }),
});

export const promptsSchema = z.object({
  prompts: z
    .array(promptAnswerSchema)
    .length(product.profile.prompts.count)
    .refine((items) => new Set(items.map((i) => i.promptId)).size === items.length, {
      message: t("errors.promptsDistinct"),
    }),
});

export const aboutSchema = z.object({
  job: optionalText(60),
  bio: optionalText(product.profile.bioMaxLength),
});

export const visibilitySchema = z.object({ visibility: z.enum(VISIBILITIES) });

/** Storage path for a profile photo: {user_id}/{uuid}.webp */
export function isOwnPhotoPath(path: string, userId: string): boolean {
  return new RegExp(`^${userId}/[0-9a-f-]{36}\\.webp$`).test(path);
}

export const photoPathSchema = z.object({ path: z.string().min(1).max(200) });
export const photoIdSchema = z.object({ photoId: z.string().uuid() });
export const photoOrderSchema = z.object({
  photoIds: z.array(z.string().uuid()).min(1).max(product.profile.photos.max),
});
