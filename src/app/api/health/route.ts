import { sql } from "drizzle-orm";
import { db, isDatabaseConfigured } from "@/db";

export const dynamic = "force-dynamic";

/**
 * Healthcheck for the running app. The database is reported separately and a
 * missing/unreachable database never takes the endpoint down, because the
 * public pages degrade gracefully to default content.
 */
export async function GET() {
  const database = isDatabaseConfigured ? "checking" : "not-configured";

  if (!isDatabaseConfigured) {
    return Response.json({ ok: true, app: true, database });
  }

  try {
    await db.execute(sql`select 1`);
    return Response.json({ ok: true, app: true, database: "connected" });
  } catch (error) {
    console.error("[health] database unreachable", error);
    return Response.json({ ok: true, app: true, database: "unreachable" });
  }
}
