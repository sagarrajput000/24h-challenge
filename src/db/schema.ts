import {
  boolean,
  date,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/**
 * Admins — no public registration. Accounts are bootstrapped from env
 * (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) and can rotate the password from the dashboard.
 */
export const admins = pgTable("admins", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull().default("Admin"),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
});

/** Server-side sessions. Only a SHA-256 hash of the cookie token is stored. */
export const adminSessions = pgTable("admin_sessions", {
  id: serial("id").primaryKey(),
  adminId: integer("admin_id")
    .notNull()
    .references(() => admins.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

/** Uploaded images (QR code, story image, announcement images). */
export const media = pgTable("media", {
  id: serial("id").primaryKey(),
  filename: text("filename").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  data: text("data").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Singleton row (id = 1) holding the challenge state and money progress. */
export const challenge = pgTable("challenge", {
  id: integer("id").primaryKey(),
  title: text("title").notNull().default("₹5,000 IN 24 HOURS"),
  description: text("description").notNull().default(""),
  targetAmount: integer("target_amount").notNull().default(5000),
  currentAmount: integer("current_amount").notNull().default(0),
  startAt: timestamp("start_at", { withTimezone: true }).notNull().defaultNow(),
  endAt: timestamp("end_at", { withTimezone: true }).notNull().defaultNow(),
  statusMode: text("status_mode").notNull().default("auto"),
  countdownEnabled: boolean("countdown_enabled").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Audit trail for every money change (who changed what, when). */
export const amountHistory = pgTable("amount_history", {
  id: serial("id").primaryKey(),
  previousAmount: integer("previous_amount").notNull(),
  newAmount: integer("new_amount").notNull(),
  delta: integer("delta").notNull().default(0),
  action: text("action").notNull(),
  note: text("note"),
  adminLabel: text("admin_label").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Singleton row (id = 1) for QR / UPI payment settings. */
export const paymentSettings = pgTable("payment_settings", {
  id: integer("id").primaryKey(),
  enabled: boolean("enabled").notNull().default(true),
  upiId: text("upi_id").notNull().default(""),
  instructions: text("instructions").notNull().default(""),
  qrMediaId: integer("qr_media_id").references(() => media.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type PurposeFields = {
  heading: string;
  subtitle: string;
  story: string;
  earningReason: string;
  personalGoal: string;
  motivation: string;
  quote: string;
  imageMediaId: number | null;
};

/** Singleton row (id = 1). Published columns are live; `draft` holds unpublished edits. */
export const purposeContent = pgTable("purpose_content", {
  id: integer("id").primaryKey(),
  heading: text("heading").notNull().default(""),
  subtitle: text("subtitle").notNull().default(""),
  story: text("story").notNull().default(""),
  earningReason: text("earning_reason").notNull().default(""),
  personalGoal: text("personal_goal").notNull().default(""),
  motivation: text("motivation").notNull().default(""),
  quote: text("quote").notNull().default(""),
  imageMediaId: integer("image_media_id").references(() => media.id, { onDelete: "set null" }),
  visible: boolean("visible").notNull().default(true),
  draft: jsonb("draft").$type<PurposeFields | null>(),
  draftSavedAt: timestamp("draft_saved_at", { withTimezone: true }),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const announcements = pgTable("announcements", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  imageMediaId: integer("image_media_id").references(() => media.id, { onDelete: "set null" }),
  pinned: boolean("pinned").notNull().default(false),
  published: boolean("published").notNull().default(true),
  displayOrder: integer("display_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const timelineEntries = pgTable("timeline_entries", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  eventDate: date("event_date"),
  dateLabel: text("date_label").notNull().default(""),
  displayOrder: integer("display_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Singleton row (id = 1) with branding, hero copy, footer and social links. */
export const websiteSettings = pgTable("website_settings", {
  id: integer("id").primaryKey(),
  siteName: text("site_name").notNull().default("24H CHALLENGE"),
  heroEyebrow: text("hero_eyebrow").notNull().default(""),
  heroHeading: text("hero_heading").notNull().default("₹5,000 IN 24 HOURS"),
  heroDescription: text("hero_description").notNull().default(""),
  aboutTitle: text("about_title").notNull().default("About this challenge"),
  aboutBody: text("about_body").notNull().default(""),
  footerNote: text("footer_note").notNull().default(""),
  contactEmail: text("contact_email").notNull().default(""),
  contactPhone: text("contact_phone").notNull().default(""),
  socialInstagram: text("social_instagram").notNull().default(""),
  socialX: text("social_x").notNull().default(""),
  socialYoutube: text("social_youtube").notNull().default(""),
  socialLinkedin: text("social_linkedin").notNull().default(""),
  accentColor: text("accent_color").notNull().default("#cbee6a"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Admin = typeof admins.$inferSelect;
export type Challenge = typeof challenge.$inferSelect;
export type AmountHistoryRow = typeof amountHistory.$inferSelect;
export type PaymentSettings = typeof paymentSettings.$inferSelect;
export type PurposeContent = typeof purposeContent.$inferSelect;
export type Announcement = typeof announcements.$inferSelect;
export type TimelineEntry = typeof timelineEntries.$inferSelect;
export type WebsiteSettings = typeof websiteSettings.$inferSelect;
export type MediaItem = typeof media.$inferSelect;
