import { z } from "zod";
import { t } from "@/lib/i18n";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email({ message: t("errors.emailInvalid") })
  .max(254);

export const otpSchema = z.object({
  email: emailSchema,
  token: z
    .string()
    .trim()
    .regex(/^\d{6}$/, { message: t("errors.otpInvalid") }),
});
