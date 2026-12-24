"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Target, TrendingUp, Wallet } from "lucide-react";
import { formatRupees, percentOf, remainingOf } from "@/lib/format";

type Props = {
  current: number;
  target: number;
  updatedAtLabel: string;
};

export function ProgressCard({ current, target, updatedAtLabel }: Props) {
  const reduce = useReducedMotion();
  const percent = percentOf(current, target);
  const remaining = remainingOf(current, target);
  const percentLabel = percent === 100 ? "100" : percent.toFixed(percent < 10 ? 1 : 0);

  return (
    <div className="card overflow-hidden p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="eyebrow">
            <TrendingUp className="size-3.5" strokeWidth={2.2} />
            Money progress
          </span>
          <div className="mt-3 flex flex-wrap items-end gap-x-3 gap-y-1">
            <motion.span
              key={current}
              initial={reduce ? undefined : { opacity: 0, y: 6 }}
              animate={reduce ? undefined : { opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="font-display text-[2.75rem] font-semibold leading-none tracking-[-0.03em] tabular-nums text-ink sm:text-[3.5rem]"
            >
              {formatRupees(current)}
            </motion.span>
            <span className="pb-1 text-[15px] text-ink-faint">of {formatRupees(target)} target</span>
          </div>
        </div>

        <span className="chip border-accent-deep/30 bg-accent/25 text-accent-ink">
          {percentLabel}% complete
        </span>
      </div>

      <div className="mt-7">
        <div
          className="relative h-3.5 w-full overflow-hidden rounded-full bg-canvas-deep"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(percent)}
          aria-label="Challenge progress"
        >
          <motion.div
            className="h-full rounded-full bg-accent"
            initial={reduce ? false : { width: 0 }}
            whileInView={{ width: `${percent}%` }}
            viewport={{ once: true }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
        <div className="mt-2 flex justify-between text-[12px] font-medium text-ink-faint">
          <span>₹0</span>
          <span>{formatRupees(target)}</span>
        </div>
      </div>

      <dl className="mt-7 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-line bg-canvas/60 p-4">
          <dt className="eyebrow">
            <Target className="size-3.5" strokeWidth={2.2} />
            Target
          </dt>
          <dd className="mt-2 font-display text-2xl font-semibold tabular-nums text-ink">
            {formatRupees(target)}
          </dd>
        </div>
        <div className="rounded-2xl border border-line bg-canvas/60 p-4">
          <dt className="eyebrow">
            <Wallet className="size-3.5" strokeWidth={2.2} />
            Remaining
          </dt>
          <dd className="mt-2 font-display text-2xl font-semibold tabular-nums text-ink">
            {formatRupees(remaining)}
          </dd>
        </div>
        <div className="rounded-2xl border border-line bg-canvas/60 p-4">
          <dt className="eyebrow">Earned</dt>
          <dd className="mt-2 font-display text-2xl font-semibold tabular-nums text-ink">
            {formatRupees(current)}
          </dd>
        </div>
      </dl>

      <p className="mt-6 text-[13px] leading-5 text-ink-faint">
        Last updated manually {updatedAtLabel}. The total changes only when a payment is recorded in
        the admin dashboard.
      </p>
    </div>
  );
}
