"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CalendarClock, Save } from "lucide-react";
import { adminRequest, errorMessage } from "@/components/admin/api-client";
import { useToast } from "@/components/admin/toast-provider";
import { Spinner, Toggle } from "@/components/admin/ui";
import { fromIstInput } from "@/lib/time";

type Props = {
  title: string;
  description: string;
  targetAmount: number;
  startAtInput: string;
  endAtInput: string;
  statusMode: string;
  countdownEnabled: boolean;
};

const STATUS_OPTIONS = [
  { value: "auto", label: "Automatic (from start & end time)" },
  { value: "live", label: "Force LIVE" },
  { value: "upcoming", label: "Force UPCOMING" },
  { value: "completed", label: "Force COMPLETED" },
];

export function ChallengeForm({
  title: initialTitle,
  description: initialDescription,
  targetAmount: initialTarget,
  startAtInput: initialStart,
  endAtInput: initialEnd,
  statusMode: initialStatus,
  countdownEnabled: initialCountdown,
}: Props) {
  const router = useRouter();
  const { push } = useToast();

  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [target, setTarget] = useState(String(initialTarget));
  const [startAt, setStartAt] = useState(initialStart);
  const [endAt, setEndAt] = useState(initialEnd);
  const [statusMode, setStatusMode] = useState(initialStatus);
  const [countdownEnabled, setCountdownEnabled] = useState(initialCountdown);
  const [busy, setBusy] = useState(false);

  async function save() {
    const start = fromIstInput(startAt);
    const end = fromIstInput(endAt);
    if (!start || !end) {
      push("Enter a valid start and end time.", "error");
      return;
    }
    if (end.getTime() <= start.getTime()) {
      push("The end time must be after the start time.", "error");
      return;
    }

    setBusy(true);
    try {
      const result = await adminRequest<{ message?: string }>("/api/admin/challenge", "POST", {
        title,
        description,
        targetAmount: target,
        startAt: start.toISOString(),
        endAt: end.toISOString(),
        statusMode,
        countdownEnabled,
      });
      push(result.message ?? "Challenge settings saved.");
      router.refresh();
    } catch (error) {
      push(errorMessage(error), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-ink">
          Challenge basics
        </h2>
        <div className="mt-4 space-y-4">
          <label className="block">
            <span className="label">Challenge title</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={140}
              className="field font-display text-[17px]"
            />
          </label>
          <label className="block">
            <span className="label">Description</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={4}
              maxLength={3000}
              className="field resize-y leading-7"
              placeholder="What is this challenge? Shown in the hero and used as the page description."
            />
          </label>
          <label className="block sm:max-w-[240px]">
            <span className="label">Target amount (₹)</span>
            <input
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              inputMode="numeric"
              className="field font-semibold tabular-nums"
            />
            <span className="mt-1.5 block text-[12px] leading-5 text-ink-faint">
              Changing this is logged in the amount history.
            </span>
          </label>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-ink">
          <CalendarClock className="size-4" strokeWidth={2.2} />
          Timing &amp; status
        </h2>
        <p className="mt-1.5 text-[13px] leading-6 text-ink-soft">
          All times are in IST (Asia/Kolkata). The countdown and status badge on the homepage follow
          these values.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">Start time (IST)</span>
            <input
              type="datetime-local"
              value={startAt}
              onChange={(event) => setStartAt(event.target.value)}
              className="field"
            />
          </label>
          <label className="block">
            <span className="label">End time (IST)</span>
            <input
              type="datetime-local"
              value={endAt}
              onChange={(event) => setEndAt(event.target.value)}
              className="field"
            />
          </label>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">Status</span>
            <select
              value={statusMode}
              onChange={(event) => setStatusMode(event.target.value)}
              className="field"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <div className="w-full">
              <Toggle
                checked={countdownEnabled}
                onChange={setCountdownEnabled}
                label="Show the countdown timer"
                hint="Turn off to hide the timer on the homepage."
              />
            </div>
          </div>
        </div>
      </section>

      <div className="sticky bottom-4 z-30 flex items-center justify-between gap-3 rounded-2xl border border-line bg-white/95 px-4 py-3 shadow-lift backdrop-blur">
        <p className="text-[13px] font-medium text-ink-soft">
          Changes go live the moment you save.
        </p>
        <button type="button" onClick={save} disabled={busy} className="btn-primary btn-sm">
          {busy ? <Spinner /> : <Save className="size-3.5" strokeWidth={2.2} />}
          Save challenge settings
        </button>
      </div>
    </div>
  );
}
