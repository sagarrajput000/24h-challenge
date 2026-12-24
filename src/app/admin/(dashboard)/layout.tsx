import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Sidebar } from "@/components/admin/sidebar";
import { AdminProviders } from "@/components/admin/toast-provider";
import { getSessionAdmin, readCsrfToken } from "@/lib/auth";
import { ensureReady } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AdminDashboardLayout({ children }: { children: ReactNode }) {
  await ensureReady();
  const admin = await getSessionAdmin();
  if (!admin) redirect("/admin/login");

  const csrfToken = await readCsrfToken();

  return (
    <AdminProviders csrfToken={csrfToken}>
      <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
        <Sidebar adminEmail={admin.email} />
        <div className="min-w-0">
          <main className="mx-auto w-full max-w-5xl px-4 py-7 sm:px-8 sm:py-10">{children}</main>
        </div>
      </div>
    </AdminProviders>
  );
}
