import { eq } from "drizzle-orm";
import { db } from "@/db";
import { amountHistory, challenge } from "@/db/schema";
import { firstIssue, jsonError, jsonOk, readJson, requireAdminRequest, serverError } from "@/lib/api";
import { formatRupees } from "@/lib/format";
import { moneySchema, normalizeAmount } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const guard = await requireAdminRequest(req, "money", 40, 60_000);
  if (!guard.admin) return guard.response;

  try {
    const parsed = moneySchema.safeParse(await readJson(req));
    if (!parsed.success) return jsonError(firstIssue(parsed.error), 400);

    const { action, note } = parsed.data;
    const amount = normalizeAmount(parsed.data.amount);

    const rows = await db.select().from(challenge).where(eq(challenge.id, 1)).limit(1);
    const row = rows[0];
    if (!row) return jsonError("The challenge record is missing.", 500);

    const previous = row.currentAmount;
    const previousTarget = row.targetAmount;
    let next = previous;
    let nextTarget = previousTarget;
    let historyAction: string = action;
    let historyNote: string | null = note || null;

    if (action === "set") {
      if (amount === null || amount < 0) return jsonError("Enter a valid amount of ₹0 or more.", 400);
      next = amount;
    } else if (action === "increase") {
      if (amount === null || amount <= 0) return jsonError("Enter an amount greater than ₹0 to add.", 400);
      next = previous + amount;
    } else if (action === "decrease") {
      if (amount === null || amount <= 0) return jsonError("Enter an amount greater than ₹0 to remove.", 400);
      if (amount > previous) {
        return jsonError(`You cannot remove more than the current total (${formatRupees(previous)}).`, 400);
      }
      next = previous - amount;
    } else if (action === "reset") {
      next = 0;
    } else if (action === "setTarget") {
      if (amount === null || amount <= 0) return jsonError("The target must be greater than ₹0.", 400);
      nextTarget = amount;
    }

    if (next === previous && nextTarget === previousTarget) {
      return jsonOk({
        currentAmount: previous,
        targetAmount: previousTarget,
        message: "Nothing changed — the total already matches.",
      });
    }

    await db
      .update(challenge)
      .set({ currentAmount: next, targetAmount: nextTarget, updatedAt: new Date() })
      .where(eq(challenge.id, 1));

    if (action === "setTarget") {
      historyNote = [`Target changed from ${formatRupees(previousTarget)} to ${formatRupees(nextTarget)}`, note]
        .filter(Boolean)
        .join(" — ");
      historyAction = "target";
    }

    await db.insert(amountHistory).values({
      previousAmount: previous,
      newAmount: next,
      delta: next - previous,
      action: historyAction,
      note: historyNote,
      adminLabel: guard.admin.email,
    });

    const messages: Record<string, string> = {
      set: `Total set to ${formatRupees(next)}.`,
      increase: `Added ${formatRupees(next - previous)} — total is now ${formatRupees(next)}.`,
      decrease: `Removed ${formatRupees(previous - next)} — total is now ${formatRupees(next)}.`,
      reset: "Total reset to ₹0.",
      setTarget: `Target updated to ${formatRupees(nextTarget)}.`,
    };

    return jsonOk({
      currentAmount: next,
      targetAmount: nextTarget,
      message: messages[action] ?? "Updated.",
    });
  } catch (error) {
    return serverError(error, "Could not update the amount.");
  }
}
