import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const links = [
  { href: "#progress", label: "Progress" },
  { href: "#support", label: "Support" },
  { href: "#story", label: "Why" },
  { href: "#updates", label: "Updates" },
  { href: "#timeline", label: "Timeline" },
];

export function SiteHeader({ siteName }: { siteName: string }) {
  return (
    <header className="surface-blur sticky top-0 z-40 border-b border-line/80">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-xl bg-ink text-[11px] font-bold tracking-tight text-accent">
            24H
          </span>
          <span className="font-display text-[15px] font-semibold tracking-[-0.01em] text-ink">
            {siteName}
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-3.5 py-2 text-[13px] font-medium text-ink-soft transition hover:bg-white hover:text-ink"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-white px-3.5 py-2 text-[13px] font-semibold text-ink transition hover:border-ink/30 hover:bg-canvas-deep/60"
        >
          Admin
          <ArrowUpRight className="size-3.5" strokeWidth={2.2} />
        </Link>
      </div>

      <div className="border-t border-line/70 md:hidden">
        <nav className="mx-auto flex w-full max-w-6xl gap-2 overflow-x-auto px-5 py-2.5 [scrollbar-width:none] sm:px-8 [&::-webkit-scrollbar]:hidden">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="shrink-0 rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-medium text-ink-soft transition active:scale-[0.97]"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
