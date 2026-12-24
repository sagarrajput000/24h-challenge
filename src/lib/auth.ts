import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { adminSessions, admins } from "@/db/schema";
import { randomToken, safeEqual, verifyPassword } from "@/lib/password";

export const SESSION_COOKIE = "c24h_session";
export const CSRF_COOKIE = "c24h_csrf";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

export type AdminSession = {
  id: number;
  email: string;
  name: string;
  sessionId: number;
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function isProduction() {
  return process.env.NODE_ENV === "production";
}

/** Create a DB-backed session and set the HttpOnly cookies. */
export async function createSession(adminId: number, userAgent?: string | null) {
  const token = randomToken(32);
  const csrf = randomToken(24);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(adminSessions).values({
    adminId,
    tokenHash: hashToken(token),
    userAgent: userAgent?.slice(0, 250) ?? null,
    expiresAt,
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction(),
    path: "/",
    expires: expiresAt,
  });
  store.set(CSRF_COOKIE, csrf, {
    httpOnly: true,
    sameSite: "strict",
    secure: isProduction(),
    path: "/",
    expires: expiresAt,
  });

  return { expiresAt };
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.delete(adminSessions).where(eq(adminSessions.tokenHash, hashToken(token)));
  }
  store.delete(SESSION_COOKIE);
  store.delete(CSRF_COOKIE);
}

/** Reads the session cookie and resolves it against the database. */
export async function getSessionAdmin(): Promise<AdminSession | null> {
  try {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const rows = await db
      .select({
        sessionId: adminSessions.id,
        adminId: admins.id,
        email: admins.email,
        name: admins.name,
      })
      .from(adminSessions)
      .innerJoin(admins, eq(admins.id, adminSessions.adminId))
      .where(
        and(
          eq(adminSessions.tokenHash, hashToken(token)),
          gt(adminSessions.expiresAt, new Date()),
        ),
      )
      .limit(1);

    const row = rows[0];
    if (!row) return null;
    return { id: row.adminId, email: row.email, name: row.name, sessionId: row.sessionId };
  } catch {
    return null;
  }
}

export async function verifyCredentials(email: string, password: string) {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !password) return null;
  const rows = await db.select().from(admins).where(eq(admins.email, normalized)).limit(1);
  const admin = rows[0];
  if (!admin) {
    // Constant-ish work to avoid trivial account enumeration through timing.
    verifyPassword(password, "scrypt$0000$0000");
    return null;
  }
  if (!verifyPassword(password, admin.passwordHash)) return null;
  return admin;
}

/**
 * CSRF: double-submit token (HttpOnly cookie compared with the x-csrf-token
 * header) plus Origin verification when the browser sends one.
 */
export async function assertCsrf(req: Request): Promise<boolean> {
  const store = await cookies();
  const cookieToken = store.get(CSRF_COOKIE)?.value;
  const headerToken = req.headers.get("x-csrf-token");
  if (!cookieToken || !headerToken) return false;
  if (!safeEqual(cookieToken, headerToken)) return false;

  const origin = req.headers.get("origin");
  if (origin) {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    try {
      if (!host || new URL(origin).host !== host) return false;
    } catch {
      return false;
    }
  }
  return true;
}

export async function readCsrfToken(): Promise<string> {
  const store = await cookies();
  return store.get(CSRF_COOKIE)?.value ?? "";
}
