import { asc } from "drizzle-orm";
import { TimelineManager, type TimelineItem } from "@/components/admin/timeline-manager";
import { AdminPageHeader } from "@/components/admin/ui";
import { db } from "@/db";
import { timelineEntries } from "@/db/schema";
import { ensureReady } from "@/lib/data";
import { formatDateOnly } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function AdminTimelinePage() {
  await ensureReady();
  const rows = await db
    .select()
    .from(timelineEntries)
    .orderBy(asc(timelineEntries.displayOrder), asc(timelineEntries.eventDate), asc(timelineEntries.id));

  const items: TimelineItem[] = rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    eventDate: row.eventDate ?? null,
    dateLabel: row.dateLabel,
    displayDate: row.dateLabel || formatDateOnly(row.eventDate),
  }));

  return (
    <div>
      <AdminPageHeader
        title="Timeline"
        description="Add milestones, checkpoints and the final result. Use the arrows to set the order they appear on the homepage."
      />
      <TimelineManager items={items} />
    </div>
  );
}
