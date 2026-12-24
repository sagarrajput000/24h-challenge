import { NextResponse } from "next/server";
import { z } from "zod";
import { assertCsrf, getSessionAdmin, type AdminSession } from "@/lib/auth";
import { ensureReady } from "@/lib/data";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export function jsonOk<T extends Record<string, unknown>>(data?: T) {
  return NextResponse.json({ ok: true as const, ...(data ?? {}) });
}

export function jsonError(error: string, status = 400) {
  return NextResponse.json({ ok: false as const, error }, { status });
}

type Guarded =
  | { admin: AdminSession; response: null }
  | { admin: null; response: NextResponse };

/** Authenticate + CSRF + rate limit for every admin mutation. */
export async function requireAdminRequest(
  req: Request,
  bucket: string,
  limit = 90,
  windowMs = 60_000,
): Promise<Guarded> {
  await ensureReady();

  const admin = await getSessionAdmin();
  if (!admin) return { admin: null, response: jsonError("You are not signed in.", 401) };

  if (!(await assertCsrf(req))) {
    return { admin: null, response: jsonError("Invalid request token. Reload the page and retry.", 403) };
  }

  const key = `${bucket}:${admin.id}:${clientIp(req)}`;
  if (!rateLimit(key, limit, windowMs)) {
    return { admin: null, response: jsonError("Too many requests. Please slow down.", 429) };
  }

  return { admin, response: null };
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

export function firstIssue(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return "Invalid input.";
  const path = issue.path.join(".");
  return path ? `${path}: ${issue.message}` : issue.message;
}

export function serverError(error: unknown, fallback = "Something went wrong.") {
  console.error("[api]", error);
  return jsonError(fallback, 500);
}
