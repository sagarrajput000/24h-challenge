import { z } from "zod";
import { parseAmount } from "@/lib/format";

const trimmed = (max: number) => z.string().trim().max(max);

const optionalText = (max: number) =>
  z
    .string()
    .max(max * 4)
    .optional()
    .transform((value) => (value ?? "").trim().slice(0, max));

/** Raw amount: parsed with `parseAmount` inside the route so errors stay explicit. */
const amountField = z.union([z.string(), z.number(), z.null()]).optional();

/** Raw media id: normalised with `normalizeMediaId` inside the route. */
const mediaIdField = z.union([z.number(), z.string(), z.null()]).optional();

export function normalizeMediaId(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = typeof value === "number" ? value : Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

export function normalizeAmount(value: unknown): number | null {
  return parseAmount(value as string | number | undefined);
}

export const loginSchema = z.object({
  email: z.string().trim().min(3).max(200),
  password: z.string().min(1).max(200),
});

export const moneySchema = z.object({
  action: z.enum(["set", "increase", "decrease", "reset", "setTarget"]),
  amount: amountField,
  note: optionalText(200),
});

export const paymentSchema = z.object({
  action: z.enum(["update", "removeQr"]).optional().default("update"),
  enabled: z.boolean().optional(),
  upiId: optionalText(120),
  instructions: optionalText(1500),
});

export const purposeFieldsSchema = z.object({
  heading: optionalText(140),
  subtitle: optionalText(240),
  story: optionalText(6000),
  earningReason: optionalText(2400),
  personalGoal: optionalText(2400),
  motivation: optionalText(2400),
  quote: optionalText(400),
  imageMediaId: mediaIdField,
});

export const purposeSchema = z.object({
  action: z.enum(["saveDraft", "publish", "discardDraft", "setVisibility"]),
  fields: purposeFieldsSchema.optional(),
  visible: z.boolean().optional(),
});

export const announcementSchema = z.object({
  title: trimmed(140).min(1, "A title is required."),
  body: optionalText(4000),
  pinned: z.boolean().optional().default(false),
  published: z.boolean().optional().default(true),
  imageMediaId: mediaIdField,
});

export const announcementUpdateSchema = z.object({
  action: z.enum(["update", "move"]).optional().default("update"),
  direction: z.enum(["up", "down"]).optional(),
  title: trimmed(140).min(1, "A title is required.").optional(),
  body: optionalText(4000).optional(),
  pinned: z.boolean().optional(),
  published: z.boolean().optional(),
  imageMediaId: mediaIdField,
});

export const timelineSchema = z.object({
  title: trimmed(140).min(1, "A title is required."),
  description: optionalText(2000),
  dateLabel: optionalText(80),
  eventDate: z
    .string()
    .trim()
    .optional()
    .transform((value) => {
      if (!value) return null;
      return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
    }),
});

export const timelineUpdateSchema = z.object({
  action: z.enum(["update", "move"]).optional().default("update"),
  direction: z.enum(["up", "down"]).optional(),
  title: trimmed(140).min(1, "A title is required.").optional(),
  description: optionalText(2000).optional(),
  dateLabel: optionalText(80).optional(),
  eventDate: z
    .string()
    .trim()
    .optional()
    .transform((value) => {
      if (!value) return null;
      return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
    }),
});

export const challengeSchema = z.object({
  title: trimmed(140).min(1, "A title is required."),
  description: optionalText(3000),
  targetAmount: amountField,
  startAt: z.string().min(1, "A start time is required."),
  endAt: z.string().min(1, "An end time is required."),
  statusMode: z.enum(["auto", "live", "upcoming", "completed"]),
  countdownEnabled: z.boolean().optional().default(true),
});

const hexColor = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #cbee6a.");

export const websiteSchema = z.object({
  siteName: trimmed(80).min(1, "A website name is required."),
  heroEyebrow: optionalText(120),
  heroHeading: trimmed(120).min(1, "A hero heading is required."),
  heroDescription: optionalText(600),
  aboutTitle: optionalText(140),
  aboutBody: optionalText(4000),
  footerNote: optionalText(300),
  contactEmail: optionalText(160),
  contactPhone: optionalText(60),
  socialInstagram: optionalText(300),
  socialX: optionalText(300),
  socialYoutube: optionalText(300),
  socialLinkedin: optionalText(300),
  accentColor: hexColor,
});

export const accountSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required."),
  newPassword: z.string().min(10, "Use at least 10 characters.").max(200),
});
