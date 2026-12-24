import Link from "next/link";
import { desc } from "drizzle-orm";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Clock,
  Megaphone,
  Milestone,
  QrCode,
  Target,
  Wallet,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/ui";
import { db } from "@/db";
import { amountHistory, announcements, timelineEntries } from "@/db/schema";
import { getPublicData } from "@/lib/data";
import { formatRupees, percentOf, remainingOf } from "@/lib/format";
import { formatIstDateTime } from "@/lib/time";

export const dynamic = "force-dynamic";

const ACTION_STYLES: Record<string, string> = {
  increase: "border-accent-deep/40 bg-accent-soft text-accent-ink",
  decrease: "border-red-200 bg-red-50 text-red-700",
  set: "border-line-strong bg-white text-ink",
  reset: "border-line-strong bg-white text-ink",
  target: "border-sky-200 bg-sky-50 text-sky-800",
};

const ACTION_LABELS: Record<string, string> = {
  increase: "Added",
  decrease: "Removed",
  set: "Set total",
  reset: "Reset",
  target: "Target",
};

export default async function AdminOverviewPage() {
  const { challenge, status, purpose, payment } = await getPublicData();

  const [history, announcementRows, timelineRows] = await Promise.all([
    db.select().from(amountHistory).orderBy(desc(amountHistory.createdAt)).limit(8),
    db
      .select({ id: announcements.id, published: announcements.published })
      .from(announcements),
    db.select({ id: timelineEntries.id }).from(timelineEntries),
  ]);

  const percent = percentOf(challenge.currentAmount, challenge.targetAmount);
  const remaining = remainingOf(challenge.currentAmount, challenge.targetAmount);
  const publishedAnnouncements = announcementRows.filter((row) => row.published).length;

  const statusLabel = status === "live" ? "LIVE" : status === "upcoming" ? "UPCOMING" : "COMPLETED";

  return (
    <div>
      <AdminPageHeader
        title="Overview"
        description="Everything on the public page comes from here. Update the total, publish content and check recent activity."
        action={
          <Link href="/" target="_blank" className="btn-ghost btn-sm">
            View public site
            <ArrowRight className="size-3.5" strokeWidth={2.2} />
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
        <section className="card p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="eyebrow">
                <Wallet className="size-3.5" strokeWidth={2.2} />
                Current total
              </span>
              <p className="mt-3 font-display text-[2.6rem] font-semibold leading-none tracking-[-0.03em] tabular-nums text-ink">
                {formatRupees(challenge.currentAmount)}
              </p>
              <p className="mt-2 text-[14px] text-ink-faint">
                of {formatRupees(challenge.targetAmount)} target · {percent.toFixed(percent < 10 ? 1 : 0)}%
                complete
              </p>
            </div>
            <span
              className={`chip ${
                status === "live"
                  ? "border-accent-deep/40 bg-accent/30 text-accent-ink"
                  : status === "completed"
                    ? "border-ink bg-ink text-white"
                    : ""
              }`}
            >
              {statusLabel}
            </span>
          </div>

          <div className="mt-6 h-3 w-full overflow-hidden rounded-full bg-canvas-deep">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-700"
              style={{ width: `${percent}%` }}
            />
          </div>

          <dl className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-line bg-canvas/60 p-4">
              <dt className="eyebrow">
                <Target className="size-3.5" strokeWidth={2.2} />
                Target
              </dt>
              <dd className="mt-2 font-display text-xl font-semibold tabular-nums text-ink">
                {formatRupees(challenge.targetAmount)}
              </dd>
            </div>
            <div className="rounded-2xl border border-line bg-canvas/60 p-4">
              <dt className="eyebrow">Remaining</dt>
              <dd className="mt-2 font-display text-xl font-semibold tabular-nums text-ink">
                {formatRupees(remaining)}
              </dd>
            </div>
            <div className="rounded-2xl border border-line bg-canvas/60 p-4">
              <dt className="eyebrow">
                <Clock className="size-3.5" strokeWidth={2.2} />
                Window
              </dt>
              <dd className="mt-2 text-[13px] font-medium leading-5 text-ink">
                {formatIstDateTime(challenge.startAt)}
                <br />
                <span className="text-ink-faint">→ {formatIstDateTime(challenge.endAt)}</span>
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap gap-2">
            <Link href="/admin/money" className="btn-primary btn-sm">
              Update the total
            </Link>
            <Link href="/admin/challenge" className="btn-ghost btn-sm">
              Challenge settings
            </Link>
          </div>
        </section>

        <section className="space-y-5">
          <div className="card p-5">
            <h2 className="eyebrow">Content status</h2>
            <ul className="mt-4 space-y-3 text-[14px]">
              <li className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-ink-soft">
                  <Megaphone className="size-4" strokeWidth={2.1} />
                  Announcements
                </span>
                <span className="font-semibold text-ink">
                  {publishedAnnouncements} live / {announcementRows.length}
                </span>
              </li>
              <li className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-ink-soft">
                  <Milestone className="size-4" strokeWidth={2.1} />
                  Timeline milestones
                </span>
                <span className="font-semibold text-ink">{timelineRows.length}</span>
              </li>
              <li className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-ink-soft">
                  <QrCode className="size-4" strokeWidth={2.1} />
                  Payment section
                </span>
                <span className="font-semibold text-ink">
                  {payment.enabled ? (payment.qrMediaId ? "QR live" : "Enabled, no QR") : "Hidden"}
                </span>
              </li>
              <li className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-ink-soft">
                  <Target className="size-4" strokeWidth={2.1} />
                  Story section
                </span>
                <span className="font-semibold text-ink">
                  {purpose.visible ? (purpose.draft ? "Visible · draft pending" : "Visible") : "Hidden"}
                </span>
              </li>
            </ul>
          </div>

          <div className="card p-5">
            <h2 className="eyebrow">Quick actions</h2>
            <div className="mt-4 grid gap-2">
              <Link href="/admin/qr" className="btn-ghost btn-sm justify-start">
                Manage QR &amp; UPI
              </Link>
              <Link href="/admin/purpose" className="btn-ghost btn-sm justify-start">
                Edit purpose &amp; story
              </Link>
              <Link href="/admin/announcements" className="btn-ghost btn-sm justify-start">
                Post an announcement
              </Link>
              <Link href="/admin/website" className="btn-ghost btn-sm justify-start">
                Website settings
              </Link>
            </div>
          </div>
        </section>
      </div>

      <section className="card mt-5 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4">
          <h2 className="font-display text-[1.15rem] font-semibold tracking-[-0.02em] text-ink">
            Recent activity
          </h2>
          <Link href="/admin/money" className="text-[13px] font-semibold text-ink-soft hover:text-ink">
            Full history →
          </Link>
        </div>

        {history.length === 0 ? (
          <p className="px-6 py-8 text-[14px] text-ink-soft">
            No money changes yet. The first update you make will show up here with a timestamp.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {history.map((row) => (
              <li key={row.id} className="flex flex-wrap items-start gap-3 px-6 py-4">
                <span
                  className={`chip mt-0.5 ${ACTION_STYLES[row.action] ?? "border-line-strong bg-white"}`}
                >
                  {row.action === "increase" ? (
                    <ArrowUpRight className="size-3.5" strokeWidth={2.2} />
                  ) : row.action === "decrease" ? (
                    <ArrowDownRight className="size-3.5" strokeWidth={2.2} />
                  ) : null}
                  {ACTION_LABELS[row.action] ?? row.action}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-medium text-ink">
                    {formatRupees(row.previousAmount)} → {formatRupees(row.newAmount)}
                    {row.delta !== 0 ? (
                      <span className="ml-2 text-ink-faint">
                        ({row.delta > 0 ? "+" : "−"}
                        {formatRupees(Math.abs(row.delta))})
                      </span>
                    ) : null}
                  </p>
                  {row.note ? (
                    <p className="mt-1 text-[13px] leading-5 text-ink-soft">{row.note}</p>
                  ) : null}
                  <p className="mt-1 text-[12px] text-ink-faint">
                    {formatIstDateTime(row.createdAt)} · {row.adminLabel}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
