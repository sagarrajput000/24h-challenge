"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import type { ChallengeStatus } from "@/lib/data";

type Props = {
  startAt: string;
  endAt: string;
  status: ChallengeStatus;
  serverNow: number;
};

function diffToParts(ms: number) {
  const clamped = Math.max(ms, 0);
  const totalSeconds = Math.floor(clamped / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

export function Countdown({ startAt, endAt, status, serverNow }: Props) {
  // Seeded from the server-rendered timestamp so the first client paint matches
  // SSR exactly (no hydration mismatch). The interval then takes over; its first
  // tick lands a second later, which is plenty accurate for a 24-hour countdown.
  const [now, setNow] = useState(serverNow);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const startMs = new Date(startAt).getTime();
  const endMs = new Date(endAt).getTime();

  let targetMs = endMs;
  let label = "Time remaining";
  if (status === "upcoming") {
    targetMs = startMs;
    label = "Challenge starts in";
  } else if (status === "completed") {
    targetMs = 0;
    label = "Challenge completed";
  }

  const parts = status === "completed" ? { days: 0, hours: 0, minutes: 0, seconds: 0 } : diffToParts(targetMs - now);

  const cells = [
    { value: String(parts.days), unit: "Days" },
    { value: pad(parts.hours), unit: "Hours" },
    { value: pad(parts.minutes), unit: "Mins" },
    { value: pad(parts.seconds), unit: "Secs" },
  ];

  return (
    <div className="card p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="eyebrow">
          <Clock className="size-3.5" strokeWidth={2.2} />
          {label}
        </span>
        <span className="chip border-accent-deep/30 bg-accent/25 text-accent-ink">
          {status === "live" ? "Running now" : status === "upcoming" ? "Not started" : "Finished"}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {cells.map((cell) => (
          <div
            key={cell.unit}
            className="rounded-2xl border border-line bg-canvas/70 px-2 py-3 text-center sm:py-4"
          >
            <div className="font-display text-2xl font-semibold tabular-nums tracking-tight sm:text-4xl">
              {cell.value}
            </div>
            <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-faint sm:text-[11px]">
              {cell.unit}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
