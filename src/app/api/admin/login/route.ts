import { eq } from "drizzle-orm";
import { db } from "@/db";
import { admins } from "@/db/schema";
import { jsonError, jsonOk, readJson, serverError } from "@/lib/api";
import { createSession, verifyCredentials } from "@/lib/auth";
import { ensureReady } from "@/lib/data";
import { clientIp, rateLimit, resetRateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    await ensureReady();

    const ip = clientIp(req);
    if (!rateLimit(`login:${ip}`, 10, 5 * 60_000)) {
      return jsonError("Too many sign-in attempts. Please try again in a few minutes.", 429);
    }

    const parsed = loginSchema.safeParse(await readJson(req));
    if (!parsed.success) return jsonError("Enter your email and password.", 400);

    const email = parsed.data.email.toLowerCase();
    if (!rateLimit(`login:email:${email}`, 10, 5 * 60_000)) {
      return jsonError("Too many sign-in attempts for this account. Try again later.", 429);
    }

    const admin = await verifyCredentials(email, parsed.data.password);
    if (!admin) return jsonError("Invalid email or password.", 401);

    await createSession(admin.id, req.headers.get("user-agent"));
    await db.update(admins).set({ lastLoginAt: new Date() }).where(eq(admins.id, admin.id));

    resetRateLimit(`login:${ip}`);
    resetRateLimit(`login:email:${email}`);

    return jsonOk({ email: admin.email, name: admin.name });
  } catch (error) {
    return serverError(error, "Could not sign in right now. Please try again.");
  }
}
