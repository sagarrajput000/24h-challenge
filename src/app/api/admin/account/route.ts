import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { adminSessions, admins } from "@/db/schema";
import { firstIssue, jsonError, jsonOk, readJson, requireAdminRequest, serverError } from "@/lib/api";
import { hashPassword, verifyPassword } from "@/lib/password";
import { accountSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const guard = await requireAdminRequest(req, "account", 20, 60_000);
  if (!guard.admin) return guard.response;

  try {
    const parsed = accountSchema.safeParse(await readJson(req));
    if (!parsed.success) return jsonError(firstIssue(parsed.error), 400);

    const rows = await db.select().from(admins).where(eq(admins.id, guard.admin.id)).limit(1);
    const admin = rows[0];
    if (!admin) return jsonError("Account not found.", 404);

    if (!verifyPassword(parsed.data.currentPassword, admin.passwordHash)) {
      return jsonError("Your current password is not correct.", 400);
    }
    if (parsed.data.currentPassword === parsed.data.newPassword) {
      return jsonError("Choose a password you have not used before.", 400);
    }

    await db
      .update(admins)
      .set({ passwordHash: hashPassword(parsed.data.newPassword) })
      .where(eq(admins.id, admin.id));

    // Sign out every other device, keep this session alive.
    await db
      .delete(adminSessions)
      .where(and(eq(adminSessions.adminId, admin.id), ne(adminSessions.id, guard.admin.sessionId)));

    return jsonOk({ message: "Password updated. Other devices were signed out." });
  } catch (error) {
    return serverError(error, "Could not update the password.");
  }
}
