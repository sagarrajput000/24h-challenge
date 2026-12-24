import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { timelineEntries } from "@/db/schema";
import { firstIssue, jsonError, jsonOk, readJson, requireAdminRequest, serverError } from "@/lib/api";
import { timelineUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

async function move(id: number, direction: "up" | "down") {
  const rows = await db
    .select({ id: timelineEntries.id })
    .from(timelineEntries)
    .orderBy(asc(timelineEntries.displayOrder), asc(timelineEntries.eventDate), asc(timelineEntries.id));

  const order = rows.map((row, index) => ({ id: row.id, order: index }));
  const index = order.findIndex((row) => row.id === id);
  if (index === -1) return false;

  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= order.length) return false;

  [order[index], order[target]] = [order[target], order[index]];

  for (const item of order) {
    await db
      .update(timelineEntries)
      .set({ displayOrder: item.order })
      .where(eq(timelineEntries.id, item.id));
  }
  return true;
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdminRequest(req, "timeline", 90, 60_000);
  if (!guard.admin) return guard.response;

  try {
    const id = Number((await params).id);
    if (!Number.isInteger(id) || id <= 0) return jsonError("Invalid milestone.", 400);

    const parsed = timelineUpdateSchema.safeParse(await readJson(req));
    if (!parsed.success) return jsonError(firstIssue(parsed.error), 400);

    const existing = (
      await db.select().from(timelineEntries).where(eq(timelineEntries.id, id)).limit(1)
    )[0];
    if (!existing) return jsonError("That milestone no longer exists.", 404);

    if (parsed.data.action === "move") {
      if (!parsed.data.direction) return jsonError("Missing direction.", 400);
      const moved = await move(id, parsed.data.direction);
      return jsonOk({ message: moved ? "Order updated." : "That milestone is already at the edge." });
    }

    const data = parsed.data;
    await db
      .update(timelineEntries)
      .set({
        ...(data.title === undefined ? {} : { title: data.title }),
        ...(data.description === undefined ? {} : { description: data.description }),
        ...(data.dateLabel === undefined ? {} : { dateLabel: data.dateLabel }),
        ...(data.eventDate === undefined ? {} : { eventDate: data.eventDate }),
        updatedAt: new Date(),
      })
      .where(eq(timelineEntries.id, id));

    return jsonOk({ message: "Milestone updated." });
  } catch (error) {
    return serverError(error, "Could not update the milestone.");
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdminRequest(req, "timeline", 90, 60_000);
  if (!guard.admin) return guard.response;

  try {
    const id = Number((await params).id);
    if (!Number.isInteger(id) || id <= 0) return jsonError("Invalid milestone.", 400);
    await db.delete(timelineEntries).where(eq(timelineEntries.id, id));
    return jsonOk({ message: "Milestone deleted." });
  } catch (error) {
    return serverError(error, "Could not delete the milestone.");
  }
}
