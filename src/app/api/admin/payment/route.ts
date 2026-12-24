import { eq } from "drizzle-orm";
import { db } from "@/db";
import { paymentSettings } from "@/db/schema";
import { firstIssue, jsonError, jsonOk, readJson, requireAdminRequest, serverError } from "@/lib/api";
import { deleteMediaIfUnused, saveUploadedImage } from "@/lib/media";
import { paymentSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const UPI_PATTERN = /^[A-Za-z0-9._-]{2,64}@[A-Za-z][A-Za-z0-9.]{1,63}$/;

export async function POST(req: Request) {
  const guard = await requireAdminRequest(req, "payment", 40, 60_000);
  if (!guard.admin) return guard.response;

  try {
    const contentType = req.headers.get("content-type") ?? "";

    // --- QR image upload / removal (multipart) ---
    if (contentType.includes("multipart/form-data")) {
      let form: FormData;
      try {
        form = await req.formData();
      } catch {
        return jsonError("Could not read the upload. Please try again.", 400);
      }

      const intent = String(form.get("intent") ?? "upload");
      const rows = await db.select().from(paymentSettings).where(eq(paymentSettings.id, 1)).limit(1);
      const current = rows[0];

      if (intent === "remove") {
        const previousId = current?.qrMediaId ?? null;
        await db
          .update(paymentSettings)
          .set({ qrMediaId: null, updatedAt: new Date() })
          .where(eq(paymentSettings.id, 1));
        await deleteMediaIfUnused(previousId);
        return jsonOk({ message: "QR code removed.", qrMediaId: null });
      }

      const file = form.get("file");
      if (!(file instanceof File)) return jsonError("No image was received.", 400);

      const saved = await saveUploadedImage(file);
      if (!saved.ok) return jsonError(saved.error, 400);

      const previousId = current?.qrMediaId ?? null;
      await db
        .update(paymentSettings)
        .set({ qrMediaId: saved.id, updatedAt: new Date() })
        .where(eq(paymentSettings.id, 1));
      if (previousId && previousId !== saved.id) await deleteMediaIfUnused(previousId);

      return jsonOk({
        message: "QR code saved.",
        qrMediaId: saved.id,
        url: saved.url,
      });
    }

    // --- Text settings ---
    const parsed = paymentSchema.safeParse(await readJson(req));
    if (!parsed.success) return jsonError(firstIssue(parsed.error), 400);
    const { enabled, upiId, instructions, action } = parsed.data;

    if (action === "removeQr") {
      const rows = await db.select().from(paymentSettings).where(eq(paymentSettings.id, 1)).limit(1);
      const previousId = rows[0]?.qrMediaId ?? null;
      await db
        .update(paymentSettings)
        .set({ qrMediaId: null, updatedAt: new Date() })
        .where(eq(paymentSettings.id, 1));
      await deleteMediaIfUnused(previousId);
      return jsonOk({ message: "QR code removed.", qrMediaId: null });
    }

    if (upiId && !UPI_PATTERN.test(upiId)) {
      return jsonError("Enter a valid UPI ID, for example yourname@bank.", 400);
    }

    await db
      .update(paymentSettings)
      .set({
        ...(enabled === undefined ? {} : { enabled }),
        ...(upiId === undefined ? {} : { upiId }),
        ...(instructions === undefined ? {} : { instructions }),
        updatedAt: new Date(),
      })
      .where(eq(paymentSettings.id, 1));

    return jsonOk({ message: "Payment settings saved." });
  } catch (error) {
    return serverError(error, "Could not save the payment settings.");
  }
}
