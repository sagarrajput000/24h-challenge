import { eq } from "drizzle-orm";
import { QrManager } from "@/components/admin/qr-manager";
import { AdminPageHeader } from "@/components/admin/ui";
import { db } from "@/db";
import { paymentSettings } from "@/db/schema";
import { ensureReady, fallbackPayment } from "@/lib/data";
import { formatIstDateTime } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function AdminQrPage() {
  await ensureReady();
  const rows = await db.select().from(paymentSettings).where(eq(paymentSettings.id, 1)).limit(1);
  const payment = rows[0] ?? fallbackPayment();

  return (
    <div>
      <AdminPageHeader
        title="QR Management"
        description="Upload, replace or remove the payment QR, update your UPI ID and control the payment instructions. The section can be hidden at any time."
      />
      <QrManager
        enabled={payment.enabled}
        upiId={payment.upiId}
        instructions={payment.instructions}
        qrMediaId={payment.qrMediaId}
        updatedAtLabel={formatIstDateTime(payment.updatedAt)}
      />
    </div>
  );
}
