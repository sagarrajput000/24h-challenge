"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  ExternalLink,
  Globe,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Milestone,
  QrCode,
  Settings,
  X,
} from "lucide-react";
import { adminRequest } from "@/components/admin/api-client";
import { Spinner } from "@/components/admin/ui";

const NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/money", label: "Money Progress", icon: IndianRupee },
  { href: "/admin/qr", label: "QR Management", icon: QrCode },
  { href: "/admin/purpose", label: "Purpose & Story", icon: BookOpen },
  { href: "/admin/announcements", label: "Announcements", icon: Megaphone },
  { href: "/admin/timeline", label: "Timeline", icon: Milestone },
  { href: "/admin/challenge", label: "Challenge Settings", icon: Settings },
  { href: "/admin/website", label: "Website Settings", icon: Globe },
];

export function Sidebar({ adminEmail }: { adminEmail: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      await adminRequest("/api/admin/logout", "POST");
    } catch {
      /* session is cleared server-side regardless */
    }
    setOpen(false);
    router.replace("/admin/login");
    router.refresh();
  }

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const navList = (
    <nav className="flex flex-1 flex-col gap-1">
      {NAV.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition ${
              active
                ? "bg-ink text-white shadow-soft"
                : "text-ink-soft hover:bg-canvas-deep/70 hover:text-ink"
            }`}
          >
            <Icon
              className={`size-4 shrink-0 ${active ? "text-accent" : "text-ink-faint"}`}
              strokeWidth={2.1}
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="mt-auto space-y-3 border-t border-line pt-4">
      <Link
        href="/"
        target="_blank"
        className="flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-medium text-ink-soft transition hover:bg-canvas-deep/70 hover:text-ink"
      >
        <ExternalLink className="size-3.5" strokeWidth={2.1} />
        View public site
      </Link>
      <div className="rounded-xl bg-canvas/70 px-3 py-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
          Signed in as
        </p>
        <p className="mt-0.5 truncate text-[13px] font-medium text-ink">{adminEmail}</p>
      </div>
      <button
        type="button"
        onClick={logout}
        disabled={busy}
        className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-[14px] font-medium text-ink-soft transition hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
      >
        {busy ? <Spinner /> : <LogOut className="size-4" strokeWidth={2.1} />}
        Logout
      </button>
    </div>
  );

  return (
    <aside className="sticky top-0 z-40 border-b border-line bg-white/85 backdrop-blur lg:h-dvh lg:border-b-0 lg:border-r">
      {/* Mobile bar */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 lg:hidden">
        <Link href="/admin" className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-xl bg-ink text-[11px] font-bold text-accent">
            24H
          </span>
          <span className="font-display text-[14px] font-semibold text-ink">Admin</span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="grid size-9 place-items-center rounded-xl border border-line-strong bg-white text-ink"
        >
          <Menu className="size-4.5" strokeWidth={2.1} />
        </button>
      </div>

      {/* Desktop nav */}
      <div className="hidden h-full flex-col gap-6 p-5 lg:flex">
        <Link href="/admin" className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-ink text-[11px] font-bold text-accent">
            24H
          </span>
          <span>
            <span className="block font-display text-[14px] font-semibold leading-tight text-ink">
              Dashboard
            </span>
            <span className="block text-[11px] uppercase tracking-[0.14em] text-ink-faint">
              Control room
            </span>
          </span>
        </Link>
        {navList}
        {footer}
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open ? (
          <motion.div
            className="fixed inset-0 z-50 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <button
              type="button"
              aria-label="Close menu"
              className="absolute inset-0 bg-ink/40"
              onClick={() => setOpen(false)}
            />
            <motion.div
              className="absolute inset-y-0 left-0 flex w-[80%] max-w-xs flex-col gap-6 overflow-y-auto bg-canvas p-5 shadow-lift"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-[15px] font-semibold text-ink">Menu</span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close menu"
                  className="grid size-9 place-items-center rounded-xl border border-line-strong bg-white text-ink"
                >
                  <X className="size-4.5" strokeWidth={2.1} />
                </button>
              </div>
              {navList}
              {footer}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </aside>
  );
}
