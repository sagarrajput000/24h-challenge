import { asc, desc } from "drizzle-orm";
import { AnnouncementsManager, type AnnouncementItem } from "@/components/admin/announcements-manager";
import { AdminPageHeader } from "@/components/admin/ui";
import { db } from "@/db";
import { announcements } from "@/db/schema";
import { ensureReady } from "@/lib/data";
import { formatIstDate } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function AdminAnnouncementsPage() {
  await ensureReady();
  const rows = await db
    .select()
    .from(announcements)
    .orderBy(asc(announcements.displayOrder), desc(announcements.createdAt));

  const items: AnnouncementItem[] = rows.map((row) => ({
    id: row.id,
    title: row.title,
    body: row.body,
    pinned: row.pinned,
    published: row.published,
    imageMediaId: row.imageMediaId,
    createdLabel: formatIstDate(row.createdAt),
  }));

  return (
    <div>
      <AdminPageHeader
        title="Announcements"
        description="Post updates, pin the important ones, control visibility and set the order. Pinned announcements always appear first on the homepage."
      />
      <AnnouncementsManager items={items} />
    </div>
  );
}
