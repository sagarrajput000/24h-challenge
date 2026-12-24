"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Minus, Plus, RotateCcw, Save, Target } from "lucide-react";
import { adminRequest, errorMessage } from "@/components/admin/api-client";
import { useToast } from "@/components/admin/toast-provider";
import { Spinner } from "@/components/admin/ui";
import { formatRupees, percentOf, remainingOf } from "@/lib/format";

export type HistoryRow = {
  id: number;
  previousAmount: number;
  newAmount: number;
  delta: number;
  action: string;
  note: string | null;
  adminLabel: string;
  createdAt: string;
  createdAtLabel: string;
};

const ACTION_LABELS: Record<string, string> = {
  increase: "Added",
  decrease: "Removed",
  set: "Set total",
  reset: "Reset",
  target: "Target",
};

export function MoneyManager({
  current,
  target,
  history,
}: {
  current: number;
  target: number;
  history: HistoryRow[];
}) {
  const router = useRouter();
  const { push } = useToast();

  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [targetInput, setTargetInput] = useState(String(target));
  // Tracks which target the input was last seeded from, so an updated value from
  // the server (after router.refresh) resets the field during render — the
  // "adjusting state when a prop changes" pattern, which avoids an effect.
  const [seededFrom, setSeededFrom] = useState(target);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (target !== seededFrom) {
    setSeededFrom(target);
    setTargetInput(String(target));
  }

  useEffect(() => {
    if (!confirmReset) return;
    const timer = window.setTimeout(() => setConfirmReset(false), 5000);
    return () => window.clearTimeout(timer);
  }, [confirmReset]);

  async function run(action: string, value?: string) {
    setBusy(action);
    try {
      const result = await adminRequest<{ message?: string }>("/api/admin/money", "POST", {
        action,
        amount: value,
        note,
      });
      push(result.message ?? "Updated.");
      setAmount("");
      setNote("");
      setConfirmReset(false);
      router.refresh();
    } catch (error) {
      push(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  const percent = percentOf(current, target);
  const remaining = remainingOf(current, target);

  return (
    <div className="space-y-5">
      <section className="card p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">Collected so far</span>
            <p className="mt-3 font-display text-[2.8rem] font-semibold leading-none tracking-[-0.03em] tabular-nums text-ink">
              {formatRupees(current)}
            </p>
            <p className="mt-2 text-[14px] text-ink-faint">
              {formatRupees(remaining)} still to go · target {formatRupees(target)}
            </p>
          </div>
          <span className="chip border-accent-deep/30 bg-accent/25 text-accent-ink">
            {percent.toFixed(percent < 10 ? 1 : 0)}% complete
          </span>
        </div>
        <div className="mt-6 h-3 w-full overflow-hidden rounded-full bg-canvas-deep">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-700"
            style={{ width: `${percent}%` }}
          />
        </div>
      </section>

      <section className="card p-6">
        <h2 className="font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-ink">
          Update the total
        </h2>
        <p className="mt-1.5 text-[13px] leading-6 text-ink-soft">
          The public page shows exactly what you set here. Nothing is calculated automatically
          &mdash; every change is logged with your admin email and a timestamp.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_1.4fr]">
          <label className="block">
            <span className="label">Amount (₹)</span>
            <span className="relative block">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[15px] text-ink-faint">
                ₹
              </span>
              <input
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                inputMode="numeric"
                placeholder="500"
                className="field pl-7 font-semibold tabular-nums"
              />
            </span>
          </label>

          <label className="block">
            <span className="label">Note (optional)</span>
            <input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={200}
              placeholder="Who paid, reference number, anything useful"
              className="field"
            />
          </label>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => run("increase", amount)}
            disabled={busy !== null || !amount.trim()}
            className="btn-accent btn-sm"
          >
            {busy === "increase" ? <Spinner /> : <Plus className="size-4" strokeWidth={2.4} />}
            Add to total
          </button>
          <button
            type="button"
            onClick={() => run("decrease", amount)}
            disabled={busy !== null || !amount.trim()}
            className="btn-ghost btn-sm"
          >
            {busy === "decrease" ? <Spinner /> : <Minus className="size-4" strokeWidth={2.4} />}
            Remove from total
          </button>
          <button
            type="button"
            onClick={() => run("set", amount)}
            disabled={busy !== null || !amount.trim()}
            className="btn-primary btn-sm"
          >
            {busy === "set" ? <Spinner /> : <Save className="size-4" strokeWidth={2.2} />}
            Set exact total
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-5">
          <button
            type="button"
            onClick={() => (confirmReset ? run("reset") : setConfirmReset(true))}
            disabled={busy !== null}
            className={confirmReset ? "btn-danger btn-sm" : "btn-ghost btn-sm"}
          >
            {busy === "reset" ? <Spinner /> : <RotateCcw className="size-4" strokeWidth={2.2} />}
            {confirmReset ? "Tap again to reset to ₹0" : "Reset total to ₹0"}
          </button>
          <p className="text-[13px] text-ink-faint">
            Resetting sets the collected amount back to zero. The history is kept.
          </p>
        </div>
      </section>

      <section className="card p-6">
        <h2 className="font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-ink">
          Target amount
        </h2>
        <p className="mt-1.5 text-[13px] leading-6 text-ink-soft">
          Changing the target recalculates the percentage and the remaining amount on the homepage.
        </p>
        <div className="mt-5 flex flex-wrap items-end gap-3">
          <label className="block w-full max-w-[220px]">
            <span className="label">Target (₹)</span>
            <span className="relative block">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[15px] text-ink-faint">
                ₹
              </span>
              <input
                value={targetInput}
                onChange={(event) => setTargetInput(event.target.value)}
                inputMode="numeric"
                className="field pl-7 font-semibold tabular-nums"
              />
            </span>
          </label>
          <button
            type="button"
            onClick={() => run("setTarget", targetInput)}
            disabled={busy !== null || !targetInput.trim() || targetInput === String(target)}
            className="btn-primary btn-sm"
          >
            {busy === "setTarget" ? <Spinner /> : <Target className="size-4" strokeWidth={2.2} />}
            Update target
          </button>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-line px-6 py-4">
          <h2 className="font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-ink">
            Amount history
          </h2>
          <p className="mt-1 text-[13px] text-ink-soft">
            Previous amount, new amount, admin and timestamp for every change.
          </p>
        </div>

        {history.length === 0 ? (
          <p className="px-6 py-8 text-[14px] text-ink-soft">
            No changes recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-line text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
                  <th className="px-6 py-3">When</th>
                  <th className="px-3 py-3">Action</th>
                  <th className="px-3 py-3">Previous</th>
                  <th className="px-3 py-3">New</th>
                  <th className="px-3 py-3">Change</th>
                  <th className="px-3 py-3">Admin</th>
                  <th className="px-6 py-3">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {history.map((row) => (
                  <tr key={row.id} className="align-top">
                    <td className="whitespace-nowrap px-6 py-3 text-ink-soft">{row.createdAtLabel}</td>
                    <td className="whitespace-nowrap px-3 py-3 font-medium text-ink">
                      {ACTION_LABELS[row.action] ?? row.action}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 tabular-nums text-ink-soft">
                      {formatRupees(row.previousAmount)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 font-semibold tabular-nums text-ink">
                      {formatRupees(row.newAmount)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 tabular-nums">
                      {row.delta === 0 ? (
                        <span className="text-ink-faint">—</span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            row.delta > 0 ? "text-emerald-700" : "text-red-700"
                          }`}
                        >
                          {row.delta > 0 ? (
                            <ArrowUpRight className="size-3.5" strokeWidth={2.4} />
                          ) : (
                            <ArrowDownRight className="size-3.5" strokeWidth={2.4} />
                          )}
                          {row.delta > 0 ? "+" : "−"}
                          {formatRupees(Math.abs(row.delta))}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-ink-soft">{row.adminLabel}</td>
                    <td className="max-w-[240px] px-6 py-3 text-ink-soft">{row.note || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
