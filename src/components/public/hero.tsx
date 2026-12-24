import { CalendarDays, HeartHandshake, MoveDownRight } from "lucide-react";
import { Countdown } from "@/components/public/countdown";
import type { ChallengeStatus } from "@/lib/data";
import { formatIstDateTime } from "@/lib/time";

type Props = {
  eyebrow: string;
  heading: string;
  description: string;
  status: ChallengeStatus;
  startAt: string;
  endAt: string;
  countdownEnabled: boolean;
  serverNow: number;
  showStoryCta: boolean;
  showPaymentCta: boolean;
};

const STATUS_STYLES: Record<ChallengeStatus, { label: string; className: string }> = {
  live: { label: "LIVE", className: "border-accent-deep/40 bg-accent text-accent-ink" },
  upcoming: { label: "UPCOMING", className: "border-line-strong bg-white text-ink-soft" },
  completed: { label: "COMPLETED", className: "border-ink bg-ink text-white" },
};

function StatusBadge({ status }: { status: ChallengeStatus }) {
  const style = STATUS_STYLES[status];
  const dot = status === "live" ? "bg-accent-ink" : status === "upcoming" ? "bg-ink-faint" : "bg-accent";

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] ${style.className}`}
    >
      <span className="relative flex size-2">
        {status === "live" && (
          <span className={`absolute inline-flex size-full animate-ping rounded-full ${dot} opacity-60`} />
        )}
        <span className={`relative inline-flex size-2 rounded-full ${dot}`} />
      </span>
      {style.label}
    </span>
  );
}

export function Hero({
  eyebrow,
  heading,
  description,
  status,
  startAt,
  endAt,
  countdownEnabled,
  serverNow,
  showStoryCta,
  showPaymentCta,
}: Props) {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-48 right-[-12%] size-[560px] rounded-full bg-accent/40 blur-[130px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-40 top-64 size-[420px] rounded-full bg-accent/20 blur-[120px]"
      />

      <div className="relative mx-auto w-full max-w-6xl px-5 pb-6 pt-12 sm:px-8 sm:pt-20 lg:pt-24">
        <div className="grid items-start gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={status} />
              {eyebrow ? (
                <span className="text-[12px] font-medium uppercase tracking-[0.16em] text-ink-faint">
                  {eyebrow}
                </span>
              ) : null}
            </div>

            <h1 className="mt-6 font-display text-[2.65rem] font-semibold leading-[0.98] tracking-[-0.035em] text-ink sm:text-6xl lg:text-[4.35rem]">
              {heading}
            </h1>

            {description ? (
              <p className="mt-6 max-w-xl text-[16px] leading-7 text-ink-soft sm:text-[17px]">
                {description}
              </p>
            ) : null}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {showPaymentCta ? (
                <a href="#support" className="btn-accent">
                  <HeartHandshake className="size-4" strokeWidth={2.2} />
                  Support the challenge
                </a>
              ) : null}
              {showStoryCta ? (
                <a href="#story" className="btn-ghost">
                  Read why I&apos;m doing this
                  <MoveDownRight className="size-4" strokeWidth={2.2} />
                </a>
              ) : null}
            </div>

            <dl className="mt-9 flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:gap-10">
              <div>
                <dt className="eyebrow">
                  <CalendarDays className="size-3.5" strokeWidth={2.2} />
                  Starts
                </dt>
                <dd className="mt-1.5 text-[15px] font-medium text-ink">{formatIstDateTime(startAt)}</dd>
              </div>
              <div>
                <dt className="eyebrow">
                  <CalendarDays className="size-3.5" strokeWidth={2.2} />
                  Ends
                </dt>
                <dd className="mt-1.5 text-[15px] font-medium text-ink">{formatIstDateTime(endAt)}</dd>
              </div>
            </dl>
          </div>

          <div className="space-y-4">
            {countdownEnabled ? (
              <Countdown
                startAt={startAt}
                endAt={endAt}
                status={status}
                serverNow={serverNow}
              />
            ) : null}

            <div className="rounded-3xl border border-line bg-white/70 p-5">
              <p className="text-[14px] leading-6 text-ink-soft">
                <span className="font-semibold text-ink">One rule:</span> the total on this page is
                updated by hand. Every rupee is logged with a timestamp in the dashboard — nothing is
                estimated and nothing is automatic.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
