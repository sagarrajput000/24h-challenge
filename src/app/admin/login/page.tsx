import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { LoginForm } from "@/app/admin/login/login-form";
import { isDatabaseConfigured } from "@/db";
import { CircleAlert } from "lucide-react";
import { getSessionAdmin } from "@/lib/auth";
import { ensureReady } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  await ensureReady();
  const admin = await getSessionAdmin();
  if (admin) redirect("/admin");

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-5 py-12">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-[-10%] size-[420px] rounded-full bg-accent/35 blur-[120px]"
      />

      <div className="relative w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-ink text-[11px] font-bold text-accent">
            24H
          </span>
          <span className="font-display text-[15px] font-semibold tracking-[-0.01em] text-ink">
            24H CHALLENGE
          </span>
        </Link>

        <div className="card p-6 sm:p-8">
          <span className="eyebrow">
            <ShieldCheck className="size-3.5" strokeWidth={2.2} />
            Private access
          </span>
          <h1 className="mt-3 font-display text-[1.9rem] font-semibold tracking-[-0.03em] text-ink">
            Admin sign in
          </h1>
          <p className="mt-2 text-[14px] leading-6 text-ink-soft">
            This dashboard is private. Accounts are created from the server environment — there is no
            public registration.
          </p>

          {!isDatabaseConfigured ? (
            <div
              role="status"
              className="mt-6 flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4"
            >
              <CircleAlert className="mt-0.5 size-4 shrink-0 text-red-700" strokeWidth={2.2} />
              <div className="text-[13px] leading-6 text-red-800">
                <p className="font-semibold">Setup incomplete — the database is not connected.</p>
                <p className="mt-1">
                  Add <code className="font-mono">DATABASE_URL</code>,{" "}
                  <code className="font-mono">ADMIN_EMAIL</code> and{" "}
                  <code className="font-mono">ADMIN_PASSWORD</code> in your host&apos;s environment
                  variables, then redeploy. Nobody can sign in until the database is connected.
                </p>
              </div>
            </div>
          ) : null}

          <div className="mt-7">
            <LoginForm />
          </div>

          <p className="mt-6 border-t border-line pt-4 text-[12px] leading-5 text-ink-faint">
            The admin account comes from the <code className="font-mono">ADMIN_EMAIL</code> and{" "}
            <code className="font-mono">ADMIN_PASSWORD</code> environment variables on your host. If
            sign-in keeps failing on a fresh deployment, check those two values — there is no public
            registration.
          </p>
        </div>

        <p className="mt-6 text-center text-[13px] text-ink-faint">
          <Link href="/" className="font-medium transition hover:text-ink">
            ← Back to the challenge
          </Link>
        </p>
      </div>
    </div>
  );
}
