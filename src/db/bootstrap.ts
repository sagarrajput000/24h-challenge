import { count, eq } from "drizzle-orm";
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
import { hashPassword, verifyPassword } from "@/lib/password";

const globalForBootstrap = globalThis as typeof globalThis & {
  __c24hBootstrap?: Promise<void> | null;
};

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

  await reconcileAdmin();
}

/**
 * Credentials used when ADMIN_EMAIL / ADMIN_PASSWORD are absent from the
 * environment. They are matched explicitly so an *untouched* placeholder can
 * be upgraded later, while a password the owner changed in the dashboard is
 * never overwritten.
 */
const PLACEHOLDER_EMAIL = "admin@24h.local";
const PLACEHOLDER_PASSWORD = "ChangeMe!24h";

/**
 * Keeps the single admin account in sync with the environment on every boot.
 *
 * Why this exists: the admin row is only created on first run. On a host like
 * Vercel the first boot usually happens before the environment variables are
 * filled in, which used to leave a placeholder account behind — and adding the
 * variables afterwards had no effect, so nobody could sign in. The rules now are:
 *
 *  1. If an admin with ADMIN_EMAIL already exists → leave it alone. A password
 *     changed from the dashboard always wins over the environment.
 *  2. Otherwise, if the only account is the untouched placeholder → upgrade it
 *     to ADMIN_EMAIL / ADMIN_PASSWORD (repairs deployments made before the
 *     variables were added).
 *  3. Otherwise, if the table is empty and both variables are present → create
 *     the account.
 *  4. With the variables missing → create the placeholder and say so in the logs.
 */
async function reconcileAdmin(): Promise<void> {
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() || "";
  const envPassword = process.env.ADMIN_PASSWORD ?? "";

  const rows = await db.select().from(admins);

  // Rule 1 — the environment never clobbers an account that already exists.
  if (envEmail && rows.some((row) => row.email === envEmail)) {
    return;
  }

  // Rule 2 — repair a deployment that was first booted without credentials.
  if (envEmail && envPassword) {
    const placeholder = rows.find((row) => row.email === PLACEHOLDER_EMAIL);
    if (placeholder && verifyPassword(PLACEHOLDER_PASSWORD, placeholder.passwordHash)) {
      await db
        .update(admins)
        .set({ email: envEmail, passwordHash: hashPassword(envPassword) })
        .where(eq(admins.id, placeholder.id));
      console.warn(`[admin] placeholder account upgraded to ${envEmail} from ADMIN_EMAIL.`);
      return;
    }

    // Rule 3 — fresh database with credentials configured.
    if (rows.length === 0) {
      await db
        .insert(admins)
        .values({ email: envEmail, name: "Admin", passwordHash: hashPassword(envPassword) })
        .onConflictDoNothing();
      return;
    }

    console.warn(
      `[admin] ADMIN_EMAIL (${envEmail}) does not match any account and the existing ` +
        "account has a custom password, so nothing was changed. Sign in with the account " +
        "already in the database, or delete the row to re-seed it.",
    );
    return;
  }

  // Rule 4 — no usable credentials in the environment.
  if (rows.length === 0) {
    await db
      .insert(admins)
      .values({
        email: PLACEHOLDER_EMAIL,
        name: "Admin",
        passwordHash: hashPassword(PLACEHOLDER_PASSWORD),
      })
      .onConflictDoNothing();
    console.warn(
      "[admin] ADMIN_EMAIL and ADMIN_PASSWORD are not set — a placeholder account was created. " +
        "Add both environment variables and redeploy to use your own credentials.",
    );
    return;
  }

  if (envEmail && !envPassword) {
    console.warn(
      "[admin] ADMIN_EMAIL is set but ADMIN_PASSWORD is missing — add both environment " +
        "variables so the admin account can be created.",
    );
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
