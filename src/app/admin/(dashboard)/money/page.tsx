import { desc } from "drizzle-orm";
import { MoneyManager, type HistoryRow } from "@/components/admin/money-manager";
import { AdminPageHeader } from "@/components/admin/ui";
import { db } from "@/db";
import { amountHistory } from "@/db/schema";
import { getChallengeRow } from "@/lib/data";
import { formatIstDateTime } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function AdminMoneyPage() {
  const challenge = await getChallengeRow();
  const rows = await db
    .select()
    .from(amountHistory)
    .orderBy(desc(amountHistory.createdAt))
    .limit(80);

  const history: HistoryRow[] = rows.map((row) => ({
    id: row.id,
    previousAmount: row.previousAmount,
    newAmount: row.newAmount,
    delta: row.delta,
    action: row.action,
    note: row.note,
    adminLabel: row.adminLabel,
    createdAt: new Date(row.createdAt).toISOString(),
    createdAtLabel: formatIstDateTime(row.createdAt),
  }));

  return (
    <div>
      <AdminPageHeader
        title="Money Progress"
        description="You control the collected amount. Increase it, decrease it, set an exact value, reset it, or change the target — every change is saved to the database and shown on the homepage."
      />
      <MoneyManager
        current={challenge.currentAmount}
        target={challenge.targetAmount}
        history={history}
      />
    </div>
  );
}
