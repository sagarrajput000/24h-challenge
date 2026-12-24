import { eq } from "drizzle-orm";
import { db } from "@/db";
import { admins } from "@/db/schema";
import { jsonError, jsonOk, readJson, serverError } from "@/lib/api";
import { createSession, verifyCredentials } from "@/lib/auth";
import { isDatabaseConfigured } from "@/db";
import { ensureReady } from "@/lib/data";
import { clientIp, rateLimit, resetRateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * Distinguishes "the deployment is not set up yet" from "wrong credentials".
 * The second is deliberately vague; the first tells the operator exactly which
 * environment variables to add, which is the single most common deployment
 * problem and is not a secret leak.
 */
async function setupProblem(): Promise<string | null> {
  if (!isDatabaseConfigured) {
    return "The database is not connected. Add DATABASE_URL, ADMIN_EMAIL and ADMIN_PASSWORD in your hosting settings, then redeploy.";
  }
  try {
    const rows = await db.select({ id: admins.id }).from(admins).limit(1);
    if (rows.length === 0) {
      return "The admin account has not been created yet. Add ADMIN_EMAIL and ADMIN_PASSWORD in your hosting settings, then redeploy and try again.";
    }
    return null;
  } catch {
    return "The database could not be reached, so nobody can sign in right now. Check DATABASE_URL in your hosting settings.";
  }
}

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

    let admin: Awaited<ReturnType<typeof verifyCredentials>> = null;
    let databaseFailed = false;
    try {
      admin = await verifyCredentials(email, parsed.data.password);
    } catch {
      // An unreachable database must fall through to the setup diagnostic
      // instead of surfacing a generic 500.
      databaseFailed = true;
    }

    if (!admin || databaseFailed) {
      const problem = await setupProblem();
      if (problem) return jsonError(problem, 503);
      return jsonError("Invalid email or password.", 401);
    }

    await createSession(admin.id, req.headers.get("user-agent"));
    await db.update(admins).set({ lastLoginAt: new Date() }).where(eq(admins.id, admin.id));

    resetRateLimit(`login:${ip}`);
    resetRateLimit(`login:email:${email}`);

    return jsonOk({ email: admin.email, name: admin.name });
  } catch (error) {
    return serverError(error, "Could not sign in right now. Please try again.");
  }
}
