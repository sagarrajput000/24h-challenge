import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { ensureBootstrap } from "@/db/bootstrap";
import {
  announcements,
  challenge,
  paymentSettings,
  purposeContent,
  timelineEntries,
  websiteSettings,
  type Announcement,
  type Challenge,
  type PaymentSettings,
  type PurposeContent,
  type TimelineEntry,
  type WebsiteSettings,
} from "@/db/schema";

export type ChallengeStatus = "live" | "upcoming" | "completed";

export type PublicData = {
  challenge: Challenge;
  payment: PaymentSettings;
  purpose: PurposeContent;
  announcements: Announcement[];
  timeline: TimelineEntry[];
  website: WebsiteSettings;
  status: ChallengeStatus;
  serverNow: number;
};

export function fallbackChallenge(): Challenge {
  const now = new Date();
  return {
    id: 1,
    title: "₹5,000 IN 24 HOURS",
    description: "",
    targetAmount: 5000,
    currentAmount: 0,
    startAt: now,
    endAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
    statusMode: "auto",
    countdownEnabled: true,
    updatedAt: now,
  };
}

export function fallbackPayment(): PaymentSettings {
  return { id: 1, enabled: true, upiId: "", instructions: "", qrMediaId: null, updatedAt: new Date() };
}

export function fallbackPurpose(): PurposeContent {
  return {
    id: 1,
    heading: "Why am I earning this?",
    subtitle: "",
    story: "",
    earningReason: "",
    personalGoal: "",
    motivation: "",
    quote: "",
    imageMediaId: null,
    visible: true,
    draft: null,
    draftSavedAt: null,
    publishedAt: null,
    updatedAt: new Date(),
  };
}

export function fallbackWebsite(): WebsiteSettings {
  return {
    id: 1,
    siteName: "24H CHALLENGE",
    heroEyebrow: "",
    heroHeading: "₹5,000 IN 24 HOURS",
    heroDescription: "",
    aboutTitle: "About this challenge",
    aboutBody: "",
    footerNote: "",
    contactEmail: "",
    contactPhone: "",
    socialInstagram: "",
    socialX: "",
    socialYoutube: "",
    socialLinkedin: "",
    accentColor: "#cbee6a",
    updatedAt: new Date(),
  };
}

export function resolveStatus(row: Challenge, now = new Date()): ChallengeStatus {
  if (row.statusMode === "live" || row.statusMode === "upcoming" || row.statusMode === "completed") {
    return row.statusMode;
  }
  if (now.getTime() < new Date(row.startAt).getTime()) return "upcoming";
  if (now.getTime() > new Date(row.endAt).getTime()) return "completed";
  return "live";
}

export async function ensureReady(): Promise<void> {
  try {
    await ensureBootstrap();
  } catch {
    // A cold database (tables not pushed yet) must never crash a page render.
  }
}

export async function getAccentHex(): Promise<string> {
  await ensureReady();
  try {
    const rows = await db
      .select({ accentColor: websiteSettings.accentColor })
      .from(websiteSettings)
      .where(eq(websiteSettings.id, 1))
      .limit(1);
    return rows[0]?.accentColor ?? "#cbee6a";
  } catch {
    return "#cbee6a";
  }
}

export async function getChallengeRow(): Promise<Challenge> {
  await ensureReady();
  try {
    const rows = await db.select().from(challenge).where(eq(challenge.id, 1)).limit(1);
    return rows[0] ?? fallbackChallenge();
  } catch {
    return fallbackChallenge();
  }
}

export async function getPublicData(): Promise<PublicData> {
  await ensureReady();
  const now = new Date();
  const serverNow = now.getTime();

  try {
    const [challengeRows, paymentRows, purposeRows, websiteRows, announcementRows, timelineRows] =
      await Promise.all([
        db.select().from(challenge).where(eq(challenge.id, 1)).limit(1),
        db.select().from(paymentSettings).where(eq(paymentSettings.id, 1)).limit(1),
        db.select().from(purposeContent).where(eq(purposeContent.id, 1)).limit(1),
        db.select().from(websiteSettings).where(eq(websiteSettings.id, 1)).limit(1),
        db
          .select()
          .from(announcements)
          .where(eq(announcements.published, true))
          .orderBy(desc(announcements.pinned), asc(announcements.displayOrder), desc(announcements.createdAt)),
        db
          .select()
          .from(timelineEntries)
          .orderBy(asc(timelineEntries.displayOrder), asc(timelineEntries.eventDate)),
      ]);

    const challengeRow = challengeRows[0] ?? fallbackChallenge();
    return {
      challenge: challengeRow,
      payment: paymentRows[0] ?? fallbackPayment(),
      purpose: purposeRows[0] ?? fallbackPurpose(),
      announcements: announcementRows,
      timeline: timelineRows,
      website: websiteRows[0] ?? fallbackWebsite(),
      status: resolveStatus(challengeRow, now),
      serverNow,
    };
  } catch {
    return {
      challenge: fallbackChallenge(),
      payment: fallbackPayment(),
      purpose: fallbackPurpose(),
      announcements: [],
      timeline: [],
      website: fallbackWebsite(),
      status: "live",
      serverNow,
    };
  }
}
