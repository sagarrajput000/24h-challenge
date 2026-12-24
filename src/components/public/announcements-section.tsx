import { Megaphone, Pin } from "lucide-react";
import type { Announcement } from "@/db/schema";
import { formatIstDate } from "@/lib/time";

export function AnnouncementsSection({ items }: { items: Announcement[] }) {
  return (
    <div>
      <span className="eyebrow">
        <Megaphone className="size-3.5" strokeWidth={2.2} />
        Updates
      </span>
      <h2 className="mt-3 font-display text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[2.5rem] sm:leading-[1.05]">
        Announcements
      </h2>
      <p className="mt-4 max-w-2xl text-[16px] leading-7 text-ink-soft">
        Pinned notes always appear first. Everything here is posted by me from the dashboard.
      </p>

      {items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-line-strong bg-white/60 p-6">
          <p className="text-[15px] leading-7 text-ink-soft">
            No announcements yet. When there is an update, it will show up here first.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          {items.map((item) => (
            <article
              key={item.id}
              className={`card p-6 ${item.pinned ? "ring-1 ring-accent-deep/40" : ""}`}
            >
              <div className="flex flex-wrap items-center gap-3">
                {item.pinned ? (
                  <span className="chip border-accent-deep/30 bg-accent/30 text-accent-ink">
                    <Pin className="size-3.5" strokeWidth={2.2} />
                    Pinned
                  </span>
                ) : null}
                <time className="text-[12px] font-medium uppercase tracking-[0.12em] text-ink-faint">
                  {formatIstDate(item.createdAt)}
                </time>
              </div>

              <h3 className="mt-3 font-display text-[1.35rem] font-semibold leading-snug tracking-[-0.02em] text-ink">
                {item.title}
              </h3>

              {item.body ? (
                <p className="mt-2.5 whitespace-pre-line text-[15px] leading-7 text-ink-soft">
                  {item.body}
                </p>
              ) : null}

              {item.imageMediaId ? (
                <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-canvas/60">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/media/${item.imageMediaId}`}
                    alt=""
                    className="max-h-72 w-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
