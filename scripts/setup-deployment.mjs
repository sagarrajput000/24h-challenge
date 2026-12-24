#!/usr/bin/env node
/**
 * Automates the whole Vercel deployment for this project.
 *
 * What it does, in order:
 *   1. Verifies the Vercel token works.
 *   2. Links the local folder to the Vercel project.
 *   3. Provisions a Postgres database (Neon via the Vercel Marketplace) and
 *      connects it to the project, which injects the connection string
 *      (POSTGRES_URL) automatically — nothing to copy-paste.
 *   4. Sets ADMIN_EMAIL and ADMIN_PASSWORD as project environment variables.
 *   5. Deploys to production and waits for it to finish.
 *   6. Checks /api/health and then signs in to /api/admin/login to prove the
 *      admin account works.
 *
 * Usage:
 *   VERCEL_TOKEN=xxxxx node scripts/setup-deployment.mjs \
 *     --email you@example.com --password yourpassword
 *
 *   npm run setup:vercel -- --token xxxxx --email you@example.com --password yourpassword
 *
 * Notes:
 *   • Vercel's API authenticates with TOKENS only — it has no email/password
 *     login endpoint, so a password-based automation is impossible. The email
 *     and password below are the ADMIN_* credentials written to the project.
 *   • Create the token at https://vercel.com/settings/tokens (scope: full account).
 *   • The token is never printed, never written to a file and never committed.
 */

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

const NPM = process.platform === "win32" ? "npm.cmd" : "npm";

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith("--")) continue;
    const key = arg.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) {
      out[key] = true;
    } else {
      out[key] = next;
      i += 1;
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));

function fail(message, hint) {
  console.error(`\n✖ ${message}`);
  if (hint) console.error(`\n${hint}`);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Inputs
// ---------------------------------------------------------------------------
const token =
  args.token ||
  process.env.VERCEL_TOKEN ||
  process.env.VERCEL_ACCESS_TOKEN ||
  "";
const email = args.email || process.env.ADMIN_EMAIL || "";
const password = args.password || process.env.ADMIN_PASSWORD || "";
const projectName = args.project || "24h-challenge";
const databaseName = args.database || `${projectName}-db`;
const teamId = args.team || process.env.VERCEL_TEAM_ID || "";
/** Skip provisioning when a database is already connected. */
const skipDatabase = Boolean(args["skip-database"]);
/** Skip `vercel deploy` when the deployment was already triggered another way. */
const skipDeploy = Boolean(args["skip-deploy"]);

if (!token) {
  fail(
    "A Vercel token is required.",
    [
      "Vercel's API does not accept an email and password — there is no such endpoint, so",
      "automating sign-in with credentials is not possible. A token is the supported way.",
      "",
      "1. Open https://vercel.com/settings/tokens",
      "2. Create a token (scope: Full Account) and copy it — you will not see it again.",
      "3. Run again, e.g.:",
      "",
      "   VERCEL_TOKEN=your_token node scripts/setup-deployment.mjs \\",
      "     --email you@example.com --password yourpassword",
      "",
      "Delete the token from Vercel as soon as this script finishes.",
    ].join("\n"),
  );
}

if (!email || !password) {
  fail(
    "The admin email and password are required.",
    [
      "They become the ADMIN_EMAIL and ADMIN_PASSWORD environment variables, which is what",
      "creates the sign-in account. Example:",
      "",
      "   node scripts/setup-deployment.mjs --email you@example.com --password yourpassword",
    ].join("\n"),
  );
}

if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  fail(`"${email}" does not look like an email address.`);
}

if (typeof password !== "string" || password.length < 6) {
  fail("The admin password must be at least 6 characters.");
}

const root = process.cwd();
if (!existsSync(`${root}/package.json`)) {
  fail(
    "Run this script from the project root (the folder that contains package.json).",
  );
}

const teamArg = teamId ? ` --team ${teamId}` : "";
const mask = (value) =>
  `${String(value).slice(0, 4)}…${String(value).slice(-4)}`;

console.log("Vercel deployment automation");
console.log("────────────────────────────");
console.log(`project    : ${projectName}`);
console.log(`database   : ${databaseName}`);
console.log(`admin email: ${email}`);
console.log(`token      : ${mask(token)}`);
console.log("");

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
let vercelBin = "";

async function run(command, { input, quiet = false, allowFail = false } = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, {
      shell: true,
      cwd: root,
      env: { ...process.env },
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      const text = chunk.toString();
      stdout += text;
      if (!quiet) process.stdout.write(text);
    });
    child.stderr.on("data", (chunk) => {
      const text = chunk.toString();
      stderr += text;
      if (!quiet) process.stderr.write(text);
    });
    child.on("error", (error) => {
      resolve({ code: 1, stdout, stderr: `${stderr}${error.message}` });
    });
    child.on("close", (code) => resolve({ code: code ?? 1, stdout, stderr }));

    if (input) {
      child.stdin.write(`${input}\n`);
    }
    child.stdin.end();
  });
}

async function vercel(argsString, options = {}) {
  if (!vercelBin) {
    const probe = await run(`${NPM} --version`, { quiet: true });
    if (probe.code !== 0) {
      fail(
        "npm is not available. Install Node.js from https://nodejs.org and try again.",
      );
    }
    // Use npx so no global install is needed.
    vercelBin =
      process.platform === "win32"
        ? "npx.cmd --yes vercel@latest"
        : "npx --yes vercel@latest";
  }
  return run(`${vercelBin} ${argsString} --token ${token}${teamArg}`, options);
}

async function step(title, fn) {
  console.log(`\n▶ ${title}`);
  const result = await fn();
  if (result === false) process.exit(1);
}

function extractUrl(text) {
  const match = /https:\/\/[a-z0-9-]+\.vercel\.app/i.exec(text);
  return match ? match[0] : null;
}

async function httpJson(url, options) {
  const res = await fetch(url, { ...options, redirect: "follow" });
  const text = await res.text();
  let body = null;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: res.status, body };
}

// ---------------------------------------------------------------------------
// 1. Verify the token
// ---------------------------------------------------------------------------
await step("Verifying the Vercel token", async () => {
  const res = await vercel("whoami", { quiet: true });
  if (res.code !== 0) {
    console.error(res.stderr || res.stdout);
    fail(
      "The Vercel token was rejected.",
      "Check that the token is correct and has not expired, then create a new one at https://vercel.com/settings/tokens",
    );
  }
  console.log(
    `✔ Signed in as ${res.stdout.trim().split("\n").pop()?.trim() || "account"}`,
  );
});

// ---------------------------------------------------------------------------
// 2. Link the project
// ---------------------------------------------------------------------------
await step(`Linking to the Vercel project "${projectName}"`, async () => {
  const res = await vercel(`link --yes --project ${projectName}`, {
    quiet: true,
  });
  if (res.code !== 0) {
    console.error(res.stderr || res.stdout);
    fail(
      `Could not link to a project named "${projectName}".`,
      [
        "Check the exact project name on https://vercel.com/dashboard and pass it with --project,",
        "or create the project first by importing the GitHub repository at https://vercel.com/new",
      ].join("\n"),
    );
  }
  console.log("✔ Project linked");
});

// ---------------------------------------------------------------------------
// 3. Provision Postgres and connect it
// ---------------------------------------------------------------------------
await step(
  skipDatabase
    ? "Skipping database provisioning (--skip-database)"
    : "Provisioning a Postgres database and connecting it to the project",
  async () => {
    if (skipDatabase) {
      console.log(
        "✔ Skipped — using the database already connected to this project",
      );
      return;
    }
    let res = await vercel(`install neon --name ${databaseName} --yes`, {
      quiet: true,
    });

    // Older CLI versions expose the same action as `integration add`.
    if (res.code !== 0) {
      console.log("  … retrying with `vercel integration add neon`");
      res = await vercel(`integration add neon --name ${databaseName} --yes`, {
        quiet: true,
      });
    }

    if (res.code !== 0) {
      const output = `${res.stderr}\n${res.stdout}`;
      console.error(output.trim().split("\n").slice(-12).join("\n"));
      fail(
        "Could not provision the database automatically.",
        [
          "This is usually one of the following:",
          "",
          "• A credit/debit card is missing on the Vercel account. Vercel requires one on file for",
          "  Marketplace provisioning, even on the Hobby plan → https://vercel.com/settings/billing",
          "• The Neon integration is not installed → https://vercel.com/integrations/neon",
          "• The CLI could not run non-interactively in this terminal.",
          "",
          "Manual fallback (60 seconds): https://vercel.com/dashboard → your project → Storage →",
          "Create Database → Neon → Create, and make sure it is connected to Production. Then run:",
          "",
          "   node scripts/setup-deployment.mjs --skip-database --email … --password …",
        ].join("\n"),
      );
    }
    console.log(
      "✔ Database provisioned and connected (POSTGRES_URL is now injected)",
    );
  },
);

// ---------------------------------------------------------------------------
// 4. Set the admin environment variables
// ---------------------------------------------------------------------------
await step("Setting ADMIN_EMAIL and ADMIN_PASSWORD", async () => {
  const entries = [
    ["ADMIN_EMAIL", email],
    ["ADMIN_PASSWORD", password],
  ];

  for (const [name, value] of entries) {
    for (const environment of ["production", "preview", "development"]) {
      const res = await vercel(`env add ${name} ${environment} --force`, {
        quiet: true,
        input: value,
      });
      if (res.code !== 0) {
        console.error(res.stderr || res.stdout);
        fail(`Could not set the ${name} variable for ${environment}.`);
      }
      console.log(`✔ ${name} → ${environment}`);
    }
  }
  console.log("✔ Admin credentials configured");
});

// ---------------------------------------------------------------------------
// 5. Deploy
// ---------------------------------------------------------------------------
const deployUrl = await step(
  skipDeploy ? "Skipping deploy (--skip-deploy)" : "Deploying to production",
  async () => {
    if (skipDeploy) {
      console.log("✔ Skipped — the deployment was already triggered");
      return undefined;
    }
    const res = await vercel("deploy --prod --yes", { quiet: false });
    if (res.code !== 0) {
      console.error(res.stderr || res.stdout);
      fail(
        "The deployment failed.",
        [
          "Open https://vercel.com/dashboard → your project → Deployments → the newest entry and",
          "read the build logs. The last red lines usually name the exact problem.",
        ].join("\n"),
      );
    }
    const url = extractUrl(`${res.stdout}\n${res.stderr}`);
    console.log(url ? `✔ Deployed → ${url}` : "✔ Deployed");
    return url;
  },
);

const baseUrl =
  deployUrl ||
  (await step("Finding the production URL", async () => {
    const res = await vercel("ls --prod --limit 1", { quiet: true });
    const url = extractUrl(res.stdout);
    if (!url) {
      fail(
        "Could not determine the production URL.",
        `Open https://${projectName}.vercel.app/api/health in a browser to check it manually.`,
      );
    }
    return url;
  }));

// ---------------------------------------------------------------------------
// 6. Verify
// ---------------------------------------------------------------------------
await step("Waiting for the deployment to serve traffic", async () => {
  for (let attempt = 1; attempt <= 12; attempt += 1) {
    const { status, body } = await httpJson(`${baseUrl}/api/health`).catch(
      () => ({
        status: 0,
        body: null,
      }),
    );
    if (status === 200) {
      console.log(`✔ Health check passed (${JSON.stringify(body)})`);
      const configured =
        body && typeof body === "object" && body.database === "connected";
      if (!configured) {
        fail(
          "The site is live but the database is not connected yet.",
          [
            "Wait a minute and re-run this script with --skip-deploy, or check the project's",
            "Storage tab to confirm the database is connected to Production.",
          ].join("\n"),
        );
      }
      return;
    }
    console.log(
      `  attempt ${attempt}/12 — status ${status || "no response"}, waiting…`,
    );
    await new Promise((resolve) => setTimeout(resolve, 10_000));
  }
  fail(
    "The deployment did not become healthy in time. Check the build logs on Vercel.",
  );
});

await step("Signing in to the admin dashboard", async () => {
  const { status, body } = await httpJson(`${baseUrl}/api/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  if (status === 200 && body?.ok) {
    console.log(`✔ Signed in as ${body.email}`);
    console.log(`\n✅ Done. Dashboard: ${baseUrl}/admin`);
    console.log(
      "   Revoke the Vercel token now: https://vercel.com/settings/tokens",
    );
    return;
  }

  fail(
    `Sign-in failed (status ${status}): ${typeof body === "object" ? body?.error : body}`,
    [
      "The database is connected but the admin row does not match these credentials. Run this",
      "once in your database's SQL editor, then redeploy:",
      "",
      "   DELETE FROM admins;",
      "",
      "Only the login row is removed — the money total, QR, story and announcements are kept.",
    ].join("\n"),
  );
});
