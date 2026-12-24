import { jsonError, jsonOk, serverError } from "@/lib/api";
import { assertCsrf, destroySession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    if (!(await assertCsrf(req))) {
      // Even with a bad token we clear the local session cookies.
      await destroySession();
      return jsonError("Session cleared. Please reload.", 403);
    }
    await destroySession();
    return jsonOk();
  } catch (error) {
    return serverError(error, "Could not sign out cleanly.");
  }
}
