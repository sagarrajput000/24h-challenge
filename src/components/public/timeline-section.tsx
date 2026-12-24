import { Milestone } from "lucide-react";
import type { TimelineEntry } from "@/db/schema";
import { formatDateOnly } from "@/lib/time";

export function TimelineSection({ items }: { items: TimelineEntry[] }) {
  return (
    <div>
      <span className="eyebrow">
        <Milestone className="size-3.5" strokeWidth={2.2} />
        The 24 hours
      </span>
      <h2 className="mt-3 font-display text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[2.5rem] sm:leading-[1.05]">
        Timeline
      </h2>
      <p className="mt-4 max-w-2xl text-[16px] leading-7 text-ink-soft">
        Milestones, checkpoints and the final result — logged as they happen.
      </p>

      {items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-line-strong bg-white/60 p-6">
          <p className="text-[15px] leading-7 text-ink-soft">
            No milestones have been added yet.
          </p>
        </div>
      ) : (
        <ol className="mt-10 space-y-8 border-l border-line pl-6 sm:pl-8">
          {items.map((item) => {
            const label = item.dateLabel || formatDateOnly(item.eventDate);
            return (
              <li key={item.id} className="relative">
                <span
                  aria-hidden
                  className="absolute -left-[29px] top-2 size-2.5 rounded-full bg-accent ring-4 ring-canvas sm:-left-[37px]"
                />
                {label ? (
                  <span className="text-[12px] font-semibold uppercase tracking-[0.16em] text-ink-faint">
                    {label}
                  </span>
                ) : null}
                <h3 className="mt-1.5 font-display text-[1.3rem] font-semibold leading-snug tracking-[-0.02em] text-ink">
                  {item.title}
                </h3>
                {item.description ? (
                  <p className="mt-2 max-w-2xl whitespace-pre-line text-[15px] leading-7 text-ink-soft">
                    {item.description}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
