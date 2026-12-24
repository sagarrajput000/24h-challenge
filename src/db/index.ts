import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

/**
 * The connection string is read at module load. It must never throw here: the
 * Next.js build imports this module while collecting page data, and on hosts
 * where env vars are only injected at runtime (or are momentarily missing) a
 * throw would abort the whole deployment.
 *
 * If the URL is missing we still construct a Pool against a harmless local
 * placeholder. `pg` connects lazily, so nothing dials the database until a
 * query runs — and every query in this app is wrapped in error handling that
 * falls back to safe defaults.
 */
/**
 * Accepts every common connection-string variable name.
 *
 * `DATABASE_URL` is the conventional name, but Vercel's own Postgres/Storage
 * integration injects `POSTGRES_URL` (plus `POSTGRES_PRISMA_URL`) instead, and
 * some providers use `POSTGRESQL_URL`. Reading all of them means a database
 * created through the hosting dashboard works with no manual copy-pasting.
 */
function readDatabaseUrl(): string {
  const candidates = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.POSTGRESQL_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.POSTGRES_URL_NON_POOLING,
  ];
  for (const candidate of candidates) {
    const value = candidate?.trim();
    if (value && /^(postgres(ql)?|postgresql):\/\//i.test(value)) return value;
  }
  return "";
}

const databaseUrl = readDatabaseUrl();

const looksLocal = /^(postgresql|postgres):\/\/[^@]*@(localhost|127\.0\.0\.1|\[::1\]|::1)[:/]/.test(
  databaseUrl,
);
const sslDisabled = /sslmode=(disable|prefer)/i.test(databaseUrl);

/** Managed Postgres (Neon, Supabase, RDS…) needs TLS; plain `sslmode=require` in pg can
 * still reject some provider chains, so we opt out of CA verification explicitly. */
const shouldUseSsl = Boolean(databaseUrl) && !looksLocal && !sslDisabled;

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    // Placeholder keeps the Pool constructor happy when the var is absent.
    connectionString: databaseUrl || "postgresql://127.0.0.1:5432/app_db",
    ...(shouldUseSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);

/** True when a connection string was provided in the environment. */
export const isDatabaseConfigured = Boolean(databaseUrl);

if (!databaseUrl && process.env.NODE_ENV === "production") {
  console.warn(
    "[db] DATABASE_URL is not set — the site will render with default content until it is added.",
  );
}
