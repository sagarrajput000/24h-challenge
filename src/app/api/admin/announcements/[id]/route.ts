import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { announcements } from "@/db/schema";
import { firstIssue, jsonError, jsonOk, readJson, requireAdminRequest, serverError } from "@/lib/api";
import { deleteMediaIfUnused } from "@/lib/media";
import { announcementUpdateSchema, normalizeMediaId } from "@/lib/validation";

export const dynamic = "force-dynamic";

async function move(id: number, direction: "up" | "down") {
  const rows = await db
    .select({ id: announcements.id })
    .from(announcements)
    .orderBy(asc(announcements.displayOrder), asc(announcements.id));

  const order = rows.map((row, index) => ({ id: row.id, order: index }));
  const index = order.findIndex((row) => row.id === id);
  if (index === -1) return false;

  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= order.length) return false;

  [order[index], order[target]] = [order[target], order[index]];

  for (const item of order) {
    await db
      .update(announcements)
      .set({ displayOrder: item.order })
      .where(eq(announcements.id, item.id));
  }
  return true;
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdminRequest(req, "announcements", 90, 60_000);
  if (!guard.admin) return guard.response;

  try {
    const id = Number((await params).id);
    if (!Number.isInteger(id) || id <= 0) return jsonError("Invalid announcement.", 400);

    const parsed = announcementUpdateSchema.safeParse(await readJson(req));
    if (!parsed.success) return jsonError(firstIssue(parsed.error), 400);

    const existing = (
      await db.select().from(announcements).where(eq(announcements.id, id)).limit(1)
    )[0];
    if (!existing) return jsonError("That announcement no longer exists.", 404);

    if (parsed.data.action === "move") {
      if (!parsed.data.direction) return jsonError("Missing direction.", 400);
      const moved = await move(id, parsed.data.direction);
      return jsonOk({
        message: moved ? "Order updated." : "That announcement is already at the edge.",
      });
    }

    const data = parsed.data;
    const nextImageId =
      data.imageMediaId === undefined ? existing.imageMediaId : normalizeMediaId(data.imageMediaId);

    await db
      .update(announcements)
      .set({
        ...(data.title === undefined ? {} : { title: data.title }),
        ...(data.body === undefined ? {} : { body: data.body }),
        ...(data.pinned === undefined ? {} : { pinned: data.pinned }),
        ...(data.published === undefined ? {} : { published: data.published }),
        imageMediaId: nextImageId,
        updatedAt: new Date(),
      })
      .where(eq(announcements.id, id));

    if (existing.imageMediaId && existing.imageMediaId !== nextImageId) {
      await deleteMediaIfUnused(existing.imageMediaId);
    }

    return jsonOk({ message: "Announcement updated." });
  } catch (error) {
    return serverError(error, "Could not update the announcement.");
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdminRequest(req, "announcements", 90, 60_000);
  if (!guard.admin) return guard.response;

  try {
    const id = Number((await params).id);
    if (!Number.isInteger(id) || id <= 0) return jsonError("Invalid announcement.", 400);

    const existing = (
      await db.select().from(announcements).where(eq(announcements.id, id)).limit(1)
    )[0];
    if (!existing) return jsonOk({ message: "Already deleted." });

    await db.delete(announcements).where(eq(announcements.id, id));
    await deleteMediaIfUnused(existing.imageMediaId);

    return jsonOk({ message: "Announcement deleted." });
  } catch (error) {
    return serverError(error, "Could not delete the announcement.");
  }
}
