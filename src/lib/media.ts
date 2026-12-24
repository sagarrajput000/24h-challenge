import { eq } from "drizzle-orm";
import { db } from "@/db";
import { announcements, media, paymentSettings, purposeContent } from "@/db/schema";

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB

const ALLOWED: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

function sniffMime(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return "image/png";
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export function mediaUrl(id: number | null | undefined): string | null {
  return id ? `/api/media/${id}` : null;
}

export type SaveMediaResult =
  | { ok: true; id: number; url: string; filename: string; sizeBytes: number }
  | { ok: false; error: string };

export async function saveUploadedImage(file: File | null): Promise<SaveMediaResult> {
  if (!file || typeof file === "string") {
    return { ok: false, error: "No file received." };
  }
  if (file.size <= 0) return { ok: false, error: "The file is empty." };
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "Images must be 4 MB or smaller." };
  }
  if (!ALLOWED[file.type]) {
    return { ok: false, error: "Only PNG, JPG and WEBP images are allowed." };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const sniffed = sniffMime(buffer);
  if (!sniffed || sniffed !== file.type) {
    return { ok: false, error: "The file contents do not look like a valid image." };
  }

  const filename = (file.name || `upload.${ALLOWED[sniffed]}`).replace(/[^\w.\- ]+/g, "_").slice(0, 120);

  try {
    const [row] = await db
      .insert(media)
      .values({
        filename,
        mimeType: sniffed,
        sizeBytes: buffer.byteLength,
        data: buffer.toString("base64"),
      })
      .returning({ id: media.id });

    return {
      ok: true,
      id: row.id,
      url: `/api/media/${row.id}`,
      filename,
      sizeBytes: buffer.byteLength,
    };
  } catch (error) {
    console.error("[media] insert failed", error);
    return { ok: false, error: "Could not save the image. Please try again." };
  }
}

/** Removes an image row once nothing references it any more. */
export async function deleteMediaIfUnused(mediaId: number | null | undefined) {
  if (!mediaId) return;
  try {
    const [paymentRef, purposeRef, announcementRef] = await Promise.all([
      db
        .select({ id: paymentSettings.id })
        .from(paymentSettings)
        .where(eq(paymentSettings.qrMediaId, mediaId))
        .limit(1),
      db
        .select({ id: purposeContent.id })
        .from(purposeContent)
        .where(eq(purposeContent.imageMediaId, mediaId))
        .limit(1),
      db
        .select({ id: announcements.id })
        .from(announcements)
        .where(eq(announcements.imageMediaId, mediaId))
        .limit(1),
    ]);
    if (paymentRef.length || purposeRef.length || announcementRef.length) return;
    await db.delete(media).where(eq(media.id, mediaId));
  } catch (error) {
    console.error("[media] cleanup failed", error);
  }
}

export async function getMediaRow(id: number) {
  const rows = await db.select().from(media).where(eq(media.id, id)).limit(1);
  return rows[0] ?? null;
}


