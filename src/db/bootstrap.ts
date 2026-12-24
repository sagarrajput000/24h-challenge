import { count } from "drizzle-orm";
import { db } from "@/db";
import {
  admins,
  announcements,
  challenge,
  paymentSettings,
  purposeContent,
  timelineEntries,
  websiteSettings,
} from "@/db/schema";
import { ensureSchema } from "@/db/schema-sql";
import { hashPassword } from "@/lib/password";

const globalForBootstrap = globalThis as typeof globalThis & {
  __c24hBootstrap?: Promise<void> | null;
};

export const DEFAULT_ADMIN_EMAIL = (process.env.ADMIN_EMAIL ?? "admin@24h.local")
  .trim()
  .toLowerCase();
export const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "ChangeMe!24h";

const PAYMENT_INSTRUCTIONS = [
  "Payments are completely voluntary. This is a personal challenge, not a fundraiser, and nothing here is owed.",
  "Scan the QR with any UPI app, or pay to the UPI ID above.",
  "Keep your transaction reference — the total is updated manually by me, so there can be a short delay.",
  "Payments are never verified automatically and no receipt is issued by this website.",
].join("\n");

async function seed() {
  // Create missing tables first so a fresh database needs no CLI step.
  await ensureSchema();

  const now = new Date();
  const startAt = now;
  const endAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  await db
    .insert(challenge)
    .values({
      id: 1,
      title: "₹5,000 IN 24 HOURS",
      description:
        "One day. One goal. ₹5,000 earned from scratch — every rupee tracked in public, from the first payment to the final total.",
      targetAmount: 5000,
      currentAmount: 0,
      startAt,
      endAt,
      statusMode: "auto",
      countdownEnabled: true,
    })
    .onConflictDoNothing();

  await db
    .insert(paymentSettings)
    .values({
      id: 1,
      enabled: true,
      upiId: "",
      instructions: PAYMENT_INSTRUCTIONS,
      qrMediaId: null,
    })
    .onConflictDoNothing();

  await db
    .insert(purposeContent)
    .values({
      id: 1,
      heading: "Why am I earning this?",
      subtitle: "My reasons, my goal and my motivation — in my own words.",
      story: "",
      earningReason: "",
      personalGoal: "",
      motivation: "",
      quote: "",
      imageMediaId: null,
      visible: true,
      draft: null,
    })
    .onConflictDoNothing();

  await db
    .insert(websiteSettings)
    .values({
      id: 1,
      siteName: "24H CHALLENGE",
      heroEyebrow: "A personal challenge · documented in public",
      heroHeading: "₹5,000 IN 24 HOURS",
      heroDescription:
        "I have 24 hours to earn ₹5,000 — and I am tracking every rupee in public. No sponsors, no shortcuts: just work, honest updates and a running total.",
      aboutTitle: "About this challenge",
      aboutBody:
        "This page is the single source of truth for my challenge: the running total, the milestones and every announcement, updated by me from the dashboard. The amount shown is recorded manually by me. Payments are voluntary and are never verified automatically by this website.",
      footerNote: "A personal 24-hour challenge, documented in public.",
      contactEmail: "",
      contactPhone: "",
      socialInstagram: "",
      socialX: "",
      socialYoutube: "",
      socialLinkedin: "",
      accentColor: "#cbee6a",
    })
    .onConflictDoNothing();

  const [{ value: announcementCount }] = await db
    .select({ value: count() })
    .from(announcements);
  if (Number(announcementCount) === 0) {
    await db.insert(announcements).values({
      title: "The challenge page is live",
      body: "Every milestone, update and the final result will be posted here. Pinned announcements always appear first.",
      pinned: true,
      published: true,
      displayOrder: 0,
    });
  }

  const [{ value: timelineCount }] = await db.select({ value: count() }).from(timelineEntries);
  if (Number(timelineCount) === 0) {
    const day = (date: Date) => date.toISOString().slice(0, 10);
    await db.insert(timelineEntries).values([
      {
        title: "The 24 hours begin",
        description: "The clock starts and the total opens at ₹0. Every update gets logged here.",
        eventDate: day(startAt),
        dateLabel: "",
        displayOrder: 0,
      },
      {
        title: "Halfway checkpoint",
        description: "Twelve hours in — progress, numbers and what is working.",
        eventDate: day(new Date(startAt.getTime() + 12 * 60 * 60 * 1000)),
        dateLabel: "",
        displayOrder: 1,
      },
      {
        title: "The 24 hours end",
        description: "Final total, final update and the result of the challenge.",
        eventDate: day(endAt),
        dateLabel: "",
        displayOrder: 2,
      },
    ]);
  }

  const [{ value: adminCount }] = await db.select({ value: count() }).from(admins);
  if (Number(adminCount) === 0) {
    await db
      .insert(admins)
      .values({
        email: DEFAULT_ADMIN_EMAIL,
        name: "Admin",
        passwordHash: hashPassword(DEFAULT_ADMIN_PASSWORD),
      })
      .onConflictDoNothing();
  }
}

/**
 * Idempotent first-run seeding. Safe to call on every request: the promise is
 * memoised per server instance and every insert is conflict-tolerant.
 */
export function ensureBootstrap(): Promise<void> {
  if (!globalForBootstrap.__c24hBootstrap) {
    globalForBootstrap.__c24hBootstrap = seed().catch((error) => {
      globalForBootstrap.__c24hBootstrap = null;
      throw error;
    });
  }
  return globalForBootstrap.__c24hBootstrap;
}
