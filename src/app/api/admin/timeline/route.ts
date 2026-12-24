import { max } from "drizzle-orm";
import { db } from "@/db";
import { timelineEntries } from "@/db/schema";
import { firstIssue, jsonError, jsonOk, readJson, requireAdminRequest, serverError } from "@/lib/api";
import { timelineSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const guard = await requireAdminRequest(req, "timeline", 60, 60_000);
  if (!guard.admin) return guard.response;

  try {
    const parsed = timelineSchema.safeParse(await readJson(req));
    if (!parsed.success) return jsonError(firstIssue(parsed.error), 400);
    const { title, description, dateLabel, eventDate } = parsed.data;

    const [maxRow] = await db
      .select({ value: max(timelineEntries.displayOrder) })
      .from(timelineEntries);
    const nextOrder = Number(maxRow?.value ?? -1) + 1;

    const [row] = await db
      .insert(timelineEntries)
      .values({
        title,
        description: description ?? "",
        dateLabel: dateLabel ?? "",
        eventDate: eventDate ?? null,
        displayOrder: nextOrder,
      })
      .returning({ id: timelineEntries.id });

    return jsonOk({ id: row.id, message: "Milestone added." });
  } catch (error) {
    return serverError(error, "Could not add the milestone.");
  }
}
