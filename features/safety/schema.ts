import { z } from "zod";

/** Mirrors the `report_reason` enum in Postgres. */
export const REPORT_REASONS = [
  "fake_profile",
  "inappropriate_photos",
  "harassment",
  "spam",
  "underage",
  "other",
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

/** Mirrors the `reports.details` CHECK. */
export const REPORT_DETAILS_MAX = 1000;

export const reportSchema = z.object({
  targetId: z.uuid(),
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().max(REPORT_DETAILS_MAX),
  messageId: z.uuid().nullable(),
  photoId: z.uuid().nullable(),
  alsoBlock: z.boolean(),
});
export type ReportInput = z.input<typeof reportSchema>;

export const ADMIN_ACTIONS = ["dismiss", "remove_photo", "remove_message", "suspend"] as const;
export type AdminAction = (typeof ADMIN_ACTIONS)[number];

export const resolveSchema = z.object({
  reportId: z.uuid(),
  action: z.enum(ADMIN_ACTIONS),
  note: z.string().trim().max(500),
});
