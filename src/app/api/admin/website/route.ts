import { eq } from "drizzle-orm";
import { db } from "@/db";
import { websiteSettings } from "@/db/schema";
import { firstIssue, jsonError, jsonOk, readJson, requireAdminRequest, serverError } from "@/lib/api";
import { normalizeUrl } from "@/lib/format";
import { websiteSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const guard = await requireAdminRequest(req, "website", 40, 60_000);
  if (!guard.admin) return guard.response;

  try {
    const parsed = websiteSchema.safeParse(await readJson(req));
    if (!parsed.success) return jsonError(firstIssue(parsed.error), 400);

    const data = parsed.data;
    const socialInstagram = normalizeUrl(data.socialInstagram ?? "");
    const socialX = normalizeUrl(data.socialX ?? "");
    const socialYoutube = normalizeUrl(data.socialYoutube ?? "");
    const socialLinkedin = normalizeUrl(data.socialLinkedin ?? "");

    for (const url of [socialInstagram, socialX, socialYoutube, socialLinkedin]) {
      if (url && !/^https?:\/\/[^\s]+$/i.test(url)) {
        return jsonError("Social links must be valid http(s) URLs.", 400);
      }
    }

    const email = (data.contactEmail ?? "").trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonError("Enter a valid contact email address.", 400);
    }

    await db
      .update(websiteSettings)
      .set({
        siteName: data.siteName,
        heroEyebrow: data.heroEyebrow ?? "",
        heroHeading: data.heroHeading,
        heroDescription: data.heroDescription ?? "",
        aboutTitle: data.aboutTitle ?? "",
        aboutBody: data.aboutBody ?? "",
        footerNote: data.footerNote ?? "",
        contactEmail: email,
        contactPhone: (data.contactPhone ?? "").trim(),
        socialInstagram,
        socialX,
        socialYoutube,
        socialLinkedin,
        accentColor: data.accentColor,
        updatedAt: new Date(),
      })
      .where(eq(websiteSettings.id, 1));

    return jsonOk({ message: "Website settings saved." });
  } catch (error) {
    return serverError(error, "Could not save the website settings.");
  }
}
