# 24H CHALLENGE — ₹5,000 IN 24 HOURS

A production-ready challenge platform: a premium public landing page that documents a personal
24-hour challenge, plus a secure admin dashboard where **every piece of content is edited by hand**
and persisted in PostgreSQL.

Nothing on the public page is hard-coded. Money totals, QR/UPI details, the "Why am I earning this?"
story, announcements, the timeline, the countdown, the challenge window, branding and the accent
colour are all managed from `/admin`.

---

> **Live site:** <https://24h-challenge.vercel.app> · Dashboard: <https://24h-challenge.vercel.app/admin>
> Health check: <https://24h-challenge.vercel.app/api/health> — returns `{"database":"connected"}` when the database is reachable.

## 1. Feature overview

### Public homepage (`/`)

| Section | What it shows | Controlled from |
| --- | --- | --- |
| Sticky header | Brand marks, section jumps, admin link | Website Settings |
| Hero | `LIVE` / `UPCOMING` / `COMPLETED` badge, headline, description, start & end times (IST), countdown timer, CTAs | Challenge Settings + Website Settings |
| Money progress | Current amount, target, remaining, % complete, animated progress bar, "last updated" note | Money Progress |
| Payment QR | The **exact QR image uploaded by the admin**, UPI ID with one-tap copy, numbered instructions, voluntary/not-verified disclaimer | QR Management |
| Why am I earning this? | Heading, subtitle, personal story, reason, goal, motivation, highlighted quote, optional supporting image | Purpose & Story |
| Announcements | Pinned items first, optional images, publish/hide, custom order | Announcements |
| Timeline | Milestones with dates or custom labels, ordered | Timeline |
| About | Admin-written introduction | Website Settings |
| Footer | Branding, footer note, contact details, social links (only the ones filled in), copyright | Website Settings |

The payment section can be switched off entirely. **No QR code is ever generated or edited by the
app** — if the admin has not uploaded one, the page says so and shows nothing fake. The page states
clearly that payments are voluntary and are never verified automatically.

### Admin dashboard (`/admin`)

Sidebar: **Overview · Money Progress · QR Management · Purpose & Story · Announcements · Timeline ·
Challenge Settings · Website Settings · Logout**

- **Overview** — current amount, target, percentage, remaining, resolved status, content status,
  recent activity feed, quick actions.
- **Money Progress** — add, remove, set an exact total, reset to ₹0, change the target; full amount
  history (previous amount → new amount, delta, note, admin email, timestamp).
- **QR Management** — upload / replace / remove the QR, edit the UPI ID and instructions,
  show/hide the payment section.
- **Purpose & Story** — edit every field, upload the supporting image, **Save draft**, **Preview**
  (private), **Publish**, **Discard draft**, **Hide/show section**. Drafts never leak to the public
  page until published.
- **Announcements** — create, edit, delete, pin/unpin, publish/unpublish, reorder, optional image.
- **Timeline** — add, edit, delete, reorder milestones, date or custom label.
- **Challenge Settings** — title, description, target, start/end (IST), status mode
  (auto/live/upcoming/completed), countdown on/off.
- **Website Settings** — website name, hero copy, about text, footer note, contact details, social
  links, accent colour (presets + custom hex), and the admin password.

---

## 2. Tech stack

- **Next.js 16** (App Router, TypeScript, server components + route handlers)
- **Tailwind CSS 4** with a small custom theme (warm off-white `#f7f4ec`, ink `#14140f`,
  soft-lime accent `#cbee6a` — overridable at runtime from the dashboard)
- **Lucide Icons**
- **Framer Motion** (subtle reveals, progress bar, toasts, drawer)
- **PostgreSQL** + **Drizzle ORM** with `drizzle-kit` migrations/push
- **Zod** for server-side validation
- Self-hosted **Inter / Inter Tight** variable fonts (no build-time network dependency)

> **Note on ORM choice:** the brief asked for Prisma. This project runs on the platform-managed
> PostgreSQL + **Drizzle ORM** adapter, so the same eight tables are modelled with
> `drizzle-orm/pg-core` (typed queries, `drizzle-kit push` migrations). Every table name, column and
> relationship requested in the brief exists — see below.

---

## 3. Project structure

```
.
├── drizzle.config.json           Drizzle Kit config (schema + local credentials)
├── next.config.ts
├── postcss.config.mjs            Tailwind 4 PostCSS plugin
├── .env / .env.example           Environment variables (never commit `.env`)
├── public/fonts/                 Self-hosted Inter + Inter Tight (woff2)
└── src/
    ├── app/
    │   ├── layout.tsx            Root layout: fonts, accent CSS vars, metadata
    │   ├── globals.css           Design tokens + component classes
    │   ├── page.tsx              PUBLIC HOMEPAGE (server component, force-dynamic)
    │   ├── admin/
    │   │   ├── login/page.tsx    Admin sign-in (noindex, redirects if already signed in)
    │   │   └── (dashboard)/
    │   │       ├── layout.tsx    Session guard + sidebar + toast provider
    │   │       ├── page.tsx      Overview
    │   │       ├── money/page.tsx
    │   │       ├── qr/page.tsx
    │   │       ├── purpose/page.tsx
    │   │       ├── announcements/page.tsx
    │   │       ├── timeline/page.tsx
    │   │       ├── challenge/page.tsx
    │   │       └── website/page.tsx
    │   └── api/
    │       ├── health/route.ts           GET  DB healthcheck
    │       ├── media/[id]/route.ts       GET  serve uploaded image bytes
    │       └── admin/
    │           ├── login/route.ts        POST sign in (rate limited)
    │           ├── logout/route.ts       POST sign out
    │           ├── csrf/route.ts         GET  issue/refresh CSRF token
    │           ├── money/route.ts        POST set/increase/decrease/reset/setTarget
    │           ├── payment/route.ts      POST update details, upload/remove QR
    │           ├── purpose/route.ts      POST saveDraft/publish/discardDraft/setVisibility
    │           ├── announcements/route.ts        POST create
    │           ├── announcements/[id]/route.ts   PATCH update|move · DELETE
    │           ├── timeline/route.ts             POST create
    │           ├── timeline/[id]/route.ts        PATCH update|move · DELETE
    │           ├── challenge/route.ts    POST update challenge settings
    │           ├── website/route.ts      POST update website settings
    │           └── account/route.ts      POST change admin password
    ├── components/
    │   ├── public/               hero, countdown, progress-card, payment-card,
    │   │                         purpose-view, announcements-section, timeline-section,
    │   │                         site-header, site-footer
    │   ├── admin/                sidebar, money-manager, qr-manager, purpose-editor,
    │   │                         announcements-manager, timeline-manager, challenge-form,
    │   │                         website-form, account-form, image-picker, api-client,
    │   │                         toast-provider, ui
    │   └── ui/                   reveal (motion wrapper), paragraphs
    ├── db/
    │   ├── index.ts              pg Pool + Drizzle client (DATABASE_URL)
    │   ├── schema.ts             All tables and inferred types
    │   └── bootstrap.ts          Idempotent first-run seed (challenge, settings, admin)
    └── lib/
        ├── api.ts                JSON helpers, requireAdminRequest (auth+CSRF+rate limit)
        ├── auth.ts               scrypt hashing, DB sessions, cookies, CSRF checks
        ├── password.ts           scrypt hash/verify, safe compare, token generator
        ├── rate-limit.ts         Fixed-window in-memory limiter
        ├── media.ts              Image validation, storage, orphan cleanup
        ├── data.ts               Public data access + status resolution + fallbacks
        ├── validation.ts         Zod schemas for every mutation
        ├── format.ts             ₹ formatting, parsing, clamping
        ├── time.ts               IST helpers (deterministic for SSR)
        └── color.ts              Accent scale derivation from one hex
```

---

## 4. Database

PostgreSQL, managed with Drizzle ORM (`src/db/schema.ts`).

| Table | Purpose | Key columns |
| --- | --- | --- |
| `admins` | Admin accounts (no public registration) | `email` (unique), `password_hash`, `last_login_at` |
| `admin_sessions` | Server-side sessions (token stored hashed) | `admin_id → admins.id`, `token_hash`, `expires_at` |
| `media` | Uploaded images (QR, story image, announcement images) | `mime_type`, `size_bytes`, `data` (base64) |
| `challenge` | Singleton row (`id = 1`) | `title`, `description`, `target_amount`, `current_amount`, `start_at`, `end_at`, `status_mode`, `countdown_enabled` |
| `amount_history` | Audit trail of every money change | `previous_amount`, `new_amount`, `delta`, `action`, `note`, `admin_label`, `created_at` |
| `payment_settings` | Singleton row (`id = 1`) | `enabled`, `upi_id`, `instructions`, `qr_media_id → media.id` |
| `purpose_content` | Singleton row (`id = 1`) — published fields + `draft` JSONB | `heading`, `subtitle`, `story`, `earning_reason`, `personal_goal`, `motivation`, `quote`, `image_media_id`, `visible`, `draft`, `draft_saved_at`, `published_at` |
| `announcements` | Many rows | `title`, `body`, `image_media_id`, `pinned`, `published`, `display_order` |
| `timeline_entries` | Many rows | `title`, `description`, `event_date`, `date_label`, `display_order` |
| `website_settings` | Singleton row (`id = 1`) | `site_name`, hero copy, about copy, footer, contacts, socials, `accent_color` |

Relationships: `admin_sessions.admin_id → admins.id` (cascade), `payment_settings.qr_media_id`,
`purpose_content.image_media_id`, `announcements.image_media_id → media.id` (set null).

**Money is stored as whole rupees** (integers) so the total can never drift through float rounding.
All timestamps are `timestamptz`; the UI reads and writes them in **IST** with a fixed offset so
server and browser render identically.

---

## 5. Environment variables

Copy `.env.example` → `.env`:

```bash
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db
ADMIN_EMAIL=admin@24h.local
ADMIN_PASSWORD=ChangeMe!24h
```

- `DATABASE_URL` — PostgreSQL connection string (server-side only).
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — used **only on the very first boot**, when `admins` is empty,
  to create the single admin account. No secrets are ever exposed to the browser bundle.

---

## 6. Local setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env        # then edit DATABASE_URL / ADMIN_EMAIL / ADMIN_PASSWORD

# 3. Create the tables (Drizzle Kit push — no migration files needed)
npx drizzle-kit push --config drizzle.config.json

# 4. Run the dev server
npm run dev                 # http://localhost:3000
```

First request to `/` (or `/admin/login`) seeds the singleton rows and the admin account
automatically — idempotent and conflict-tolerant.

### Useful commands

```bash
npm run dev            # development server
npm run build          # production build
npm run start          # production server
npm run typecheck      # tsc --noEmit
npm run lint           # eslint
npx drizzle-kit push --config drizzle.config.json   # apply schema changes
```

### Admin sign-in

1. Open `http://localhost:3000/admin` → you are redirected to `/admin/login`.
2. Sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`
   (defaults: `admin@24h.local` / `ChangeMe!24h`).
3. **Immediately change the password:** Website Settings → Admin account → Update password.
   This signs out every other device.

There is no public registration endpoint and no way to create a second admin from the UI. To reset
the password from the server, clear the row and re-boot with a new `ADMIN_PASSWORD`:

```sql
DELETE FROM admins;   -- next boot recreates the account from env
```

---

## 7. Image uploads

- Uploads go to `POST /api/admin/media` (or `/api/admin/payment` for the QR) as `multipart/form-data`.
- Accepted types: PNG, JPG, WEBP. Max 4 MB. The declared MIME type **and** the magic bytes are both
  validated, so a text file renamed to `.png` is rejected.
- Bytes are stored in PostgreSQL (`media` table) and served from `/api/media/[id]` with
  `Cache-Control: immutable`, `X-Content-Type-Options: nosniff`.
- Replacing or removing an image deletes the old row once nothing references it any more.
- Storing images in the database means deployments are stateless and no third-party bucket is
  required. To move to S3/R2/Cloudinary later, swap `saveUploadedImage` and `mediaUrl` in
  `src/lib/media.ts` — nothing else changes.

---

## 8. Security

- **Password hashing** — scrypt with a random 16-byte salt per password (`src/lib/password.ts`).
- **Sessions** — random 32-byte token in an `HttpOnly`, `SameSite=Lax` cookie (`Secure` in
  production); only the SHA-256 hash is stored in `admin_sessions`, with a 12-hour expiry.
- **Protected routes** — the dashboard layout resolves the session server-side and redirects to
  `/admin/login`; every admin API route independently re-checks the session and returns `401`.
- **CSRF** — double-submit token (`c24h_csrf`, `HttpOnly` + `SameSite=Strict`) compared against the
  `x-csrf-token` header on every mutation, plus `Origin` verification when the browser sends one.
- **Rate limiting** — 10 sign-in attempts per IP and per account per 5 minutes (successful sign-ins
  reset the counter); 30–90 mutations per minute per admin for the rest of the API.
- **Server-side validation** — every payload is parsed with Zod and re-checked against business
  rules (end after start, cannot remove more than the current total, valid UPI ID format, hex colour,
  http(s) URLs).
- **No credential leakage** — `DATABASE_URL`, `ADMIN_*` are read only in server code; no
  `NEXT_PUBLIC_*` secrets exist.
- **No public registration** — the admin row is created only from the server environment.
- **Password change** invalidates all other sessions for that admin.

---

## 9. Deployment

1. Provision PostgreSQL and set `DATABASE_URL` (plus `ADMIN_EMAIL` / `ADMIN_PASSWORD`) in your host's
   environment settings — never commit them.
2. Apply the schema once from a machine that can reach the database:

   ```bash
   # local database (reads drizzle.config.json)
   npx drizzle-kit push --config drizzle.config.json

   # hosted database — never commit these credentials, pass them through env
   npx drizzle-kit push --dialect=postgresql --schema=./src/db/schema.ts --url="$DATABASE_URL"
   ```
3. Build and start:

   ```bash
   npm run build
   npm run start        # binds to $PORT
   ```

4. Healthcheck: `GET /api/health` → `{"ok":true}`.
5. On a fresh database the first page request seeds defaults; sign in at `/admin` and change the
   password immediately.
6. Put the site behind HTTPS — session cookies automatically gain the `Secure` flag when
   `NODE_ENV=production`.

---

## 10. Content checklist after deployment

1. **Website Settings** — website name, hero eyebrow/heading/description, about text, footer note,
   contact details, social links, accent colour.
2. **Challenge Settings** — title, description, target, start/end (IST), status mode, countdown.
3. **QR Management** — upload your own UPI QR, add the UPI ID and instructions, keep the payment
   section on or off.
4. **Purpose & Story** — write your story, save a draft, preview it, then publish.
5. **Announcements** — post your first update and pin it.
6. **Timeline** — add milestones (start, checkpoints, result).
7. **Money Progress** — record the running total manually; every change is logged.

All of it is reflected on the homepage instantly — no code deployment needed.

---

## 11. Publishing the source to GitHub

This project already contains a git repository with an initial commit on `main`, plus a
`.gitignore` that keeps `node_modules/`, `.next/` and **`.env`** out of version control (only
`.env.example` is tracked).

### A. Create an empty repository on GitHub

1. Go to <https://github.com/new>.
2. Repository name: `24h-challenge` (or anything you like).
3. Visibility: **Private** if you want the story/settings private until launch.
4. **Do not** tick "Add a README file", "Add .gitignore" or "Choose a license" — they would
   collide with the commit that already exists here.
5. Click **Create repository**.

### B. Push from your machine

If the folder already has `.git` (it does in this workspace):

```bash
git remote add origin https://github.com/<your-username>/<repo-name>.git
git branch -M main
git push -u origin main
```

If you exported the files without `.git`:

```bash
git init -b main
git add -A
git commit -m "Initial commit"
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```

**Authentication:** GitHub no longer accepts your account password over HTTPS. Use either

- a **Personal Access Token**: GitHub → Settings → Developer settings → Personal access tokens →
  Tokens (classic) → Generate new token with the `repo` scope, then paste the token when git asks
  for a "Password"; or
- the **GitHub CLI**:

  ```bash
  gh auth login
  gh repo create 24h-challenge --private --source=. --remote=origin --push
  ```

### C. Keep your secrets out of the repo

`.env` is gitignored, so `DATABASE_URL`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` stay on your machine.
Confirm before every push:

```bash
git status            # `.env` must never appear
git check-ignore -v .env
git ls-files | grep -E '(^|/)\.env'    # should print only .env.example
```

Anyone who clones the repository copies `.env.example` → `.env` and fills in their own values.

### D. GitHub is not a web host

GitHub Pages only serves static files, so it cannot run this app (Next.js server rendering +
PostgreSQL + admin API routes). Use GitHub for version control and deploy the same repository to a
Node host — see section 9. The usual setup is **Vercel** (auto-deploys on every push) plus a hosted
Postgres such as **Neon** or **Supabase**, with `DATABASE_URL`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`
added as environment variables in the host's dashboard.

---

## 12. Phone-only workflow (no computer needed)

Everything below can be done from an Android browser. You never need a terminal on the phone.

### A. Push the code to GitHub with a one-time code

The GitHub CLI device flow needs only a browser on any device:

1. Open <https://github.com/login/device> in the phone browser (or the GitHub app) and sign in.
2. Enter the one-time code shown by whoever ran `gh auth login` for you.
3. Authorise — the repository is then created and pushed from the server that holds the code.

If you are doing it yourself in Termux:

```bash
pkg install git gh -y
gh auth login          # choose GitHub.com → HTTPS → Login with a web browser
gh repo create 24h-challenge --private --source=. --remote=origin --push
```

### B. Download the source onto the phone (fallback)

A ZIP of the tracked project files (no `node_modules`, no `.next`, **no `.env`**) is served at
`/24h-challenge-source.zip` on the preview link. Open that URL in the phone browser to download it.
It is regenerated with `git archive --format=zip -o public/24h-challenge-source.zip HEAD` and is
gitignored, so it never ends up inside the repository.

To push it yourself from the phone:

1. Install **Termux** from F-Droid (the Play Store build is outdated).
2. `pkg install git unzip -y`
3. `termux-setup-storage`, then `cd ~/storage/downloads`
4. `unzip 24h-challenge-source.zip -d challenge && cd challenge`
5. `git init -b main && git add -A && git commit -m "Initial commit"`
6. `git remote add origin https://github.com/<you>/<repo>.git && git push -u origin main`
   (use a Personal Access Token as the password)

### C. Deploy from the phone browser

1. **Database:** create a free Postgres at <https://neon.tech> (or Supabase) and copy the
   connection string.
2. **Host:** at <https://vercel.com> → *Add New → Project* → import the GitHub repository.
3. Add environment variables: `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
4. Tap **Deploy**. On the first page request the app creates all tables and seeds the defaults
   by itself (section 11 note) — **no `drizzle-kit push` step is needed**.
5. Open `https://<your-app>.vercel.app/admin`, sign in, and change the password straight away.

Every later `git push` redeploys automatically.

---

## 13. Windows: push the project to GitHub from your PC

This is the recommended path when you have a Windows computer. You do **not** need a terminal
beyond a few copy-paste lines, and you do **not** need Node.js, Docker or PostgreSQL just to push.

### Step 1 — Download the project onto Windows

1. Open your preview link in the browser and add `/24h-challenge-source.zip` to the end, e.g.
   `https://<your-preview-host>/24h-challenge-source.zip`.
2. Save the file (it contains every tracked project file — **no** `node_modules`, `.next` or `.env`).
3. Right-click the ZIP → **Extract All…** → choose a short path such as
   `C:\Users\<YourName>\Documents\24h-challenge`.

### Step 2 — Install Git for Windows

Download <https://git-scm.com/download/win> and accept the default options. This gives you **Git
Bash** and **Git Credential Manager** (so GitHub sign-in happens in a browser, no token typing).

*Prefer no typing at all?* Install **GitHub Desktop** (<https://desktop.github.com>) instead — see
Step 6.

### Step 3 — Create an empty repository on GitHub

1. Go to <https://github.com/new>.
2. Name it `24h-challenge` (or anything you like), pick **Private** or **Public**.
3. **Leave "Add a README file", ".gitignore" and "license" unticked** — the project already has
   them.
4. Click **Create repository** and copy the HTTPS URL it shows.

### Step 4 — Push from Windows

Open the extracted folder, right-click inside it → **Open Git Bash here**, then run:

```bash
git init -b main
git add -A
git commit -m "24H Challenge: public site + admin dashboard"
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```

On the first push a browser window opens → sign in to GitHub → **Authorize Git Credential
Manager**. That is the only authentication step; the credentials are stored and reused.

**If the push is rejected** with `rejected ... fetch first`, the repository was created with a
README. Fix it without losing anything:

```bash
git pull --rebase origin main
git push -u origin main
```

### Step 5 — Check what was uploaded

Refresh the repository page on GitHub. You should see `src/`, `public/`, `package.json`,
`README.md`, `.env.example`, `.gitignore` — and **no `.env` file**. Confirm locally at any time:

```bash
git ls-files | grep "\.env"     # prints only .env.example
```

Your `DATABASE_URL`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` stay on your PC because `.env` is ignored.

### Step 6 — No-command alternative: GitHub Desktop

1. Install GitHub Desktop and sign in.
2. **File → Add Local Repository…** → pick the extracted folder. If it says the folder is not a
   repository, click **create a repository** on that same path.
3. Write a commit message, click **Commit to main**.
4. Click **Publish repository**, untick "Keep this code private" if you want it public.

### Step 7 — Optional: run it locally on Windows

Only if you want to preview on `localhost` (needs Node.js from <https://nodejs.org>):

```bash
copy .env.example .env
notepad .env
```

Set `DATABASE_URL` to a hosted Postgres string (Neon/Supabase — your local PC has no database),
then set `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Save, then in Git Bash:

```bash
npm install
npm run dev
```

Open `http://localhost:3000` (public site) and `http://localhost:3000/admin` (dashboard, sign in
with the values you just put in `.env`). **No database migration command is needed** — on the first
page request the app creates all tables and seeds the defaults by itself.

### Step 8 — Put it online

1. Push to GitHub (Step 4 or 6).
2. At <https://vercel.com> → **Add New → Project** → import the repository.
3. Add environment variables `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
4. Click **Deploy**, then open `/admin` on the new URL and change the password.

Every later `git push` redeploys automatically. GitHub Pages cannot host this app (it is not a
static site).

---

## 14. One-command deployment automation

`scripts/setup-deployment.mjs` automates the entire Vercel setup: it links the project,
provisions a Postgres database (Neon via the Vercel Marketplace), sets the admin credentials,
deploys to production and then verifies the site is live **and** that sign-in works.

```bash
# 1. Create a token at https://vercel.com/settings/tokens (scope: Full Account)
# 2. From the project root:
npm run setup:vercel -- --token YOUR_TOKEN --email you@example.com --password yourpassword
```

Useful flags:

| Flag | Purpose |
| --- | --- |
| `--project <name>` | Vercel project name (default `24h-challenge`) |
| `--database <name>` | Database store name (default `<project>-db`) |
| `--team <id>` | Team ID, when the project lives in a team |
| `--skip-database` | Skip provisioning when a database is already connected |
| `--skip-deploy` | Skip `vercel deploy` when a deployment was already triggered |

The token is passed as an argument and never printed, written to a file or committed. **Delete it
from Vercel as soon as the script finishes.**

### Why the script needs a token and not an email + password

Vercel's API has no email/password authentication endpoint at all — tokens are the only supported
method, so automating sign-in with credentials is impossible by design. The email and password
passed to the script are the **admin credentials** written to the project as `ADMIN_EMAIL` and
`ADMIN_PASSWORD`; they are not used to log in to Vercel.

### If provisioning fails

The script prints the exact cause and the manual fallback. The usual reasons are a missing card on
the Vercel account (Vercel requires one on file for Marketplace provisioning even on the Hobby plan,
see <https://vercel.com/settings/billing>), or the Neon integration not being installed. In either
case create the database manually (project → **Storage** → **Create Database** → Neon), then re-run
with `--skip-database`.
