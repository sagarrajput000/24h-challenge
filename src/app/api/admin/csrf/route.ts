import { cookies } from "next/headers";
import { jsonError, jsonOk, serverError } from "@/lib/api";
import { CSRF_COOKIE, getSessionAdmin } from "@/lib/auth";
import { ensureReady } from "@/lib/data";
import { randomToken } from "@/lib/password";

export const dynamic = "force-dynamic";

/** Re-issues the CSRF cookie for a valid session (self-healing). */
export async function GET() {
  try {
    await ensureReady();
    const admin = await getSessionAdmin();
    if (!admin) return jsonError("You are not signed in.", 401);

    const store = await cookies();
    let token = store.get(CSRF_COOKIE)?.value;
    if (!token) {
      token = randomToken(24);
      store.set(CSRF_COOKIE, token, {
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 12,
      });
    }
    return jsonOk({ token });
  } catch (error) {
    return serverError(error);
  }
}
