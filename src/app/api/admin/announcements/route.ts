import { max } from "drizzle-orm";
import { db } from "@/db";
import { announcements } from "@/db/schema";
import { firstIssue, jsonError, jsonOk, readJson, requireAdminRequest, serverError } from "@/lib/api";
import { announcementSchema, normalizeMediaId } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const guard = await requireAdminRequest(req, "announcements", 60, 60_000);
  if (!guard.admin) return guard.response;

  try {
    const parsed = announcementSchema.safeParse(await readJson(req));
    if (!parsed.success) return jsonError(firstIssue(parsed.error), 400);
    const { title, body, pinned, published, imageMediaId } = parsed.data;

    const [maxRow] = await db
      .select({ value: max(announcements.displayOrder) })
      .from(announcements);
    const nextOrder = Number(maxRow?.value ?? -1) + 1;

    const [row] = await db
      .insert(announcements)
      .values({
        title,
        body: body ?? "",
        pinned,
        published,
        imageMediaId: normalizeMediaId(imageMediaId),
        displayOrder: nextOrder,
      })
      .returning({ id: announcements.id });

    return jsonOk({ id: row.id, message: "Announcement created." });
  } catch (error) {
    return serverError(error, "Could not create the announcement.");
  }
}
