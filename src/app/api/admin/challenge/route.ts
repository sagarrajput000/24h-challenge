import { eq } from "drizzle-orm";
import { db } from "@/db";
import { amountHistory, challenge } from "@/db/schema";
import { firstIssue, jsonError, jsonOk, readJson, requireAdminRequest, serverError } from "@/lib/api";
import { formatRupees } from "@/lib/format";
import { challengeSchema, normalizeAmount } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const guard = await requireAdminRequest(req, "challenge", 40, 60_000);
  if (!guard.admin) return guard.response;

  try {
    const parsed = challengeSchema.safeParse(await readJson(req));
    if (!parsed.success) return jsonError(firstIssue(parsed.error), 400);

    const { title, description, startAt, endAt, statusMode, countdownEnabled } = parsed.data;
    const targetAmount = normalizeAmount(parsed.data.targetAmount);
    if (targetAmount === null || targetAmount <= 0) {
      return jsonError("The target must be a whole number greater than ₹0.", 400);
    }

    const start = new Date(startAt);
    const end = new Date(endAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return jsonError("Enter a valid start and end time.", 400);
    }
    if (end.getTime() <= start.getTime()) {
      return jsonError("The end time must be after the start time.", 400);
    }

    const rows = await db.select().from(challenge).where(eq(challenge.id, 1)).limit(1);
    const row = rows[0];
    if (!row) return jsonError("The challenge record is missing.", 500);

    await db
      .update(challenge)
      .set({
        title,
        description: description ?? "",
        targetAmount,
        startAt: start,
        endAt: end,
        statusMode,
        countdownEnabled,
        updatedAt: new Date(),
      })
      .where(eq(challenge.id, 1));

    if (targetAmount !== row.targetAmount) {
      await db.insert(amountHistory).values({
        previousAmount: row.currentAmount,
        newAmount: row.currentAmount,
        delta: 0,
        action: "target",
        note: `Target changed from ${formatRupees(row.targetAmount)} to ${formatRupees(targetAmount)}`,
        adminLabel: guard.admin.email,
      });
    }

    return jsonOk({ message: "Challenge settings saved." });
  } catch (error) {
    return serverError(error, "Could not save the challenge settings.");
  }
}
