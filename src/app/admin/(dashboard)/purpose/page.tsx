import { eq } from "drizzle-orm";
import { PurposeEditor } from "@/components/admin/purpose-editor";
import { AdminPageHeader } from "@/components/admin/ui";
import { db } from "@/db";
import { purposeContent, type PurposeFields } from "@/db/schema";
import { ensureReady, fallbackPurpose } from "@/lib/data";
import { formatIstDateTime } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function AdminPurposePage() {
  await ensureReady();
  const rows = await db.select().from(purposeContent).where(eq(purposeContent.id, 1)).limit(1);
  const row = rows[0] ?? fallbackPurpose();

  const published: PurposeFields = {
    heading: row.heading,
    subtitle: row.subtitle,
    story: row.story,
    earningReason: row.earningReason,
    personalGoal: row.personalGoal,
    motivation: row.motivation,
    quote: row.quote,
    imageMediaId: row.imageMediaId,
  };

  return (
    <div>
      <AdminPageHeader
        title="Purpose & Story"
        description="Write the “Why am I earning this?” section in your own words. Save a draft, preview it privately, then publish — the homepage updates instantly, with no code deployment."
      />
      <PurposeEditor
        published={published}
        draft={row.draft ?? null}
        visible={row.visible}
        publishedAtLabel={row.publishedAt ? formatIstDateTime(row.publishedAt) : null}
        draftSavedAtLabel={row.draftSavedAt ? formatIstDateTime(row.draftSavedAt) : null}
      />
    </div>
  );
}
