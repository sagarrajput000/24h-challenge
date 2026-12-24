import { eq } from "drizzle-orm";
import { AccountForm } from "@/components/admin/account-form";
import { AdminPageHeader } from "@/components/admin/ui";
import { WebsiteForm, type WebsiteFormValues } from "@/components/admin/website-form";
import { db } from "@/db";
import { websiteSettings } from "@/db/schema";
import { getSessionAdmin } from "@/lib/auth";
import { ensureReady, fallbackWebsite } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AdminWebsitePage() {
  await ensureReady();
  const [admin, rows] = await Promise.all([
    getSessionAdmin(),
    db.select().from(websiteSettings).where(eq(websiteSettings.id, 1)).limit(1),
  ]);
  const row = rows[0] ?? fallbackWebsite();

  const initial: WebsiteFormValues = {
    siteName: row.siteName,
    heroEyebrow: row.heroEyebrow,
    heroHeading: row.heroHeading,
    heroDescription: row.heroDescription,
    aboutTitle: row.aboutTitle,
    aboutBody: row.aboutBody,
    footerNote: row.footerNote,
    contactEmail: row.contactEmail,
    contactPhone: row.contactPhone,
    socialInstagram: row.socialInstagram,
    socialX: row.socialX,
    socialYoutube: row.socialYoutube,
    socialLinkedin: row.socialLinkedin,
    accentColor: row.accentColor,
  };

  return (
    <div>
      <AdminPageHeader
        title="Website Settings"
        description="Branding, hero copy, about text, footer, contact details, social links and the accent colour — all editable without touching code."
      />
      <div className="space-y-5">
        <WebsiteForm initial={initial} />
        <AccountForm email={admin?.email ?? ""} />
      </div>
    </div>
  );
}
