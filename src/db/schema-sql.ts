import { sql } from "drizzle-orm";
import { db } from "@/db";

/**
 * Idempotent DDL mirroring `src/db/schema.ts` exactly (same tables, columns,
 * defaults, constraint names and foreign keys as `drizzle-kit push`).
 *
 * Why this exists: it lets the app create its own tables on first request, so
 * a deployment only needs a DATABASE_URL — no terminal, no migration command.
 * `drizzle-kit push` stays the source of truth for schema changes; this file
 * must be updated whenever `schema.ts` changes.
 */
const STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS public.admins (
    id serial NOT NULL,
    email text NOT NULL,
    name text DEFAULT 'Admin'::text NOT NULL,
    password_hash text NOT NULL,
    created_at timestamptz DEFAULT now() NOT NULL,
    last_login_at timestamptz,
    CONSTRAINT admins_pkey PRIMARY KEY (id),
    CONSTRAINT admins_email_unique UNIQUE (email)
  )`,
  `CREATE TABLE IF NOT EXISTS public.media (
    id serial NOT NULL,
    filename text NOT NULL,
    mime_type text NOT NULL,
    size_bytes integer NOT NULL,
    data text NOT NULL,
    created_at timestamptz DEFAULT now() NOT NULL,
    CONSTRAINT media_pkey PRIMARY KEY (id)
  )`,
  `CREATE TABLE IF NOT EXISTS public.admin_sessions (
    id serial NOT NULL,
    admin_id integer NOT NULL,
    token_hash text NOT NULL,
    user_agent text,
    created_at timestamptz DEFAULT now() NOT NULL,
    expires_at timestamptz NOT NULL,
    CONSTRAINT admin_sessions_pkey PRIMARY KEY (id),
    CONSTRAINT admin_sessions_token_hash_unique UNIQUE (token_hash),
    CONSTRAINT admin_sessions_admin_id_admins_id_fk FOREIGN KEY (admin_id)
      REFERENCES public.admins(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS public.challenge (
    id integer NOT NULL,
    title text DEFAULT '₹5,000 IN 24 HOURS'::text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    target_amount integer DEFAULT 5000 NOT NULL,
    current_amount integer DEFAULT 0 NOT NULL,
    start_at timestamptz DEFAULT now() NOT NULL,
    end_at timestamptz DEFAULT now() NOT NULL,
    status_mode text DEFAULT 'auto'::text NOT NULL,
    countdown_enabled boolean DEFAULT true NOT NULL,
    updated_at timestamptz DEFAULT now() NOT NULL,
    CONSTRAINT challenge_pkey PRIMARY KEY (id)
  )`,
  `CREATE TABLE IF NOT EXISTS public.amount_history (
    id serial NOT NULL,
    previous_amount integer NOT NULL,
    new_amount integer NOT NULL,
    delta integer DEFAULT 0 NOT NULL,
    action text NOT NULL,
    note text,
    admin_label text NOT NULL,
    created_at timestamptz DEFAULT now() NOT NULL,
    CONSTRAINT amount_history_pkey PRIMARY KEY (id)
  )`,
  `CREATE TABLE IF NOT EXISTS public.payment_settings (
    id integer NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    upi_id text DEFAULT ''::text NOT NULL,
    instructions text DEFAULT ''::text NOT NULL,
    qr_media_id integer,
    updated_at timestamptz DEFAULT now() NOT NULL,
    CONSTRAINT payment_settings_pkey PRIMARY KEY (id),
    CONSTRAINT payment_settings_qr_media_id_media_id_fk FOREIGN KEY (qr_media_id)
      REFERENCES public.media(id) ON DELETE SET NULL
  )`,
  `CREATE TABLE IF NOT EXISTS public.purpose_content (
    id integer NOT NULL,
    heading text DEFAULT ''::text NOT NULL,
    subtitle text DEFAULT ''::text NOT NULL,
    story text DEFAULT ''::text NOT NULL,
    earning_reason text DEFAULT ''::text NOT NULL,
    personal_goal text DEFAULT ''::text NOT NULL,
    motivation text DEFAULT ''::text NOT NULL,
    quote text DEFAULT ''::text NOT NULL,
    image_media_id integer,
    visible boolean DEFAULT true NOT NULL,
    draft jsonb,
    draft_saved_at timestamptz,
    published_at timestamptz,
    updated_at timestamptz DEFAULT now() NOT NULL,
    CONSTRAINT purpose_content_pkey PRIMARY KEY (id),
    CONSTRAINT purpose_content_image_media_id_media_id_fk FOREIGN KEY (image_media_id)
      REFERENCES public.media(id) ON DELETE SET NULL
  )`,
  `CREATE TABLE IF NOT EXISTS public.announcements (
    id serial NOT NULL,
    title text NOT NULL,
    body text DEFAULT ''::text NOT NULL,
    image_media_id integer,
    pinned boolean DEFAULT false NOT NULL,
    published boolean DEFAULT true NOT NULL,
    display_order integer DEFAULT 0 NOT NULL,
    created_at timestamptz DEFAULT now() NOT NULL,
    updated_at timestamptz DEFAULT now() NOT NULL,
    CONSTRAINT announcements_pkey PRIMARY KEY (id),
    CONSTRAINT announcements_image_media_id_media_id_fk FOREIGN KEY (image_media_id)
      REFERENCES public.media(id) ON DELETE SET NULL
  )`,
  `CREATE TABLE IF NOT EXISTS public.timeline_entries (
    id serial NOT NULL,
    title text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    event_date date,
    date_label text DEFAULT ''::text NOT NULL,
    display_order integer DEFAULT 0 NOT NULL,
    created_at timestamptz DEFAULT now() NOT NULL,
    updated_at timestamptz DEFAULT now() NOT NULL,
    CONSTRAINT timeline_entries_pkey PRIMARY KEY (id)
  )`,
  `CREATE TABLE IF NOT EXISTS public.website_settings (
    id integer NOT NULL,
    site_name text DEFAULT '24H CHALLENGE'::text NOT NULL,
    hero_eyebrow text DEFAULT ''::text NOT NULL,
    hero_heading text DEFAULT '₹5,000 IN 24 HOURS'::text NOT NULL,
    hero_description text DEFAULT ''::text NOT NULL,
    about_title text DEFAULT 'About this challenge'::text NOT NULL,
    about_body text DEFAULT ''::text NOT NULL,
    footer_note text DEFAULT ''::text NOT NULL,
    contact_email text DEFAULT ''::text NOT NULL,
    contact_phone text DEFAULT ''::text NOT NULL,
    social_instagram text DEFAULT ''::text NOT NULL,
    social_x text DEFAULT ''::text NOT NULL,
    social_youtube text DEFAULT ''::text NOT NULL,
    social_linkedin text DEFAULT ''::text NOT NULL,
    accent_color text DEFAULT '#cbee6a'::text NOT NULL,
    updated_at timestamptz DEFAULT now() NOT NULL,
    CONSTRAINT website_settings_pkey PRIMARY KEY (id)
  )`,
];

const REQUIRED_TABLES = [
  "admins",
  "admin_sessions",
  "media",
  "challenge",
  "amount_history",
  "payment_settings",
  "purpose_content",
  "announcements",
  "timeline_entries",
  "website_settings",
] as const;

async function schemaIsReady(): Promise<boolean> {
  try {
    const present = await db.execute<{ table_name: string }>(
      sql.raw(
        `select table_name from information_schema.tables
         where table_schema = 'public' and table_name in (${REQUIRED_TABLES.map((t) => `'${t}'`).join(", ")})`,
      ),
    );
    const rows = present.rows ?? [];
    return REQUIRED_TABLES.every((table) => rows.some((row) => row.table_name === table));
  } catch {
    return false;
  }
}

/** Creates any missing tables. Safe to call repeatedly; never throws. */
export async function ensureSchema(): Promise<boolean> {
  try {
    if (await schemaIsReady()) return true;
    for (const statement of STATEMENTS) {
      await db.execute(sql.raw(statement));
    }
    return true;
  } catch (error) {
    console.error("[schema] could not create tables automatically", error);
    return false;
  }
}
