import { eq } from "drizzle-orm";
import { db } from "@/db";
import { purposeContent, type PurposeFields } from "@/db/schema";
import { firstIssue, jsonError, jsonOk, readJson, requireAdminRequest, serverError } from "@/lib/api";
import { deleteMediaIfUnused } from "@/lib/media";
import { normalizeMediaId, purposeSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

function toFields(input: NonNullable<ReturnType<typeof purposeSchema.parse>["fields"]>): PurposeFields {
  return {
    heading: input.heading ?? "",
    subtitle: input.subtitle ?? "",
    story: input.story ?? "",
    earningReason: input.earningReason ?? "",
    personalGoal: input.personalGoal ?? "",
    motivation: input.motivation ?? "",
    quote: input.quote ?? "",
    imageMediaId: normalizeMediaId(input.imageMediaId),
  };
}

export async function POST(req: Request) {
  const guard = await requireAdminRequest(req, "purpose", 60, 60_000);
  if (!guard.admin) return guard.response;

  try {
    const parsed = purposeSchema.safeParse(await readJson(req));
    if (!parsed.success) return jsonError(firstIssue(parsed.error), 400);

    const rows = await db.select().from(purposeContent).where(eq(purposeContent.id, 1)).limit(1);
    const row = rows[0];
    if (!row) return jsonError("The story record is missing.", 500);

    const fields = parsed.data.fields ? toFields(parsed.data.fields) : null;
    const now = new Date();

    if (parsed.data.action === "saveDraft") {
      if (!fields) return jsonError("Nothing to save.", 400);
      await db
        .update(purposeContent)
        .set({ draft: fields, draftSavedAt: now, updatedAt: now })
        .where(eq(purposeContent.id, 1));
      return jsonOk({ message: "Draft saved. It is not public yet.", draft: fields });
    }

    if (parsed.data.action === "discardDraft") {
      await db
        .update(purposeContent)
        .set({ draft: null, draftSavedAt: null, updatedAt: now })
        .where(eq(purposeContent.id, 1));
      return jsonOk({ message: "Draft discarded." });
    }

    if (parsed.data.action === "setVisibility") {
      const visible = parsed.data.visible ?? true;
      await db
        .update(purposeContent)
        .set({ visible, updatedAt: now })
        .where(eq(purposeContent.id, 1));
      return jsonOk({
        message: visible ? "Section is now visible on the homepage." : "Section hidden from the homepage.",
        visible,
      });
    }

    // publish
    const source = fields ?? row.draft;
    if (!source) return jsonError("There is nothing to publish yet.", 400);

    await db
      .update(purposeContent)
      .set({
        heading: source.heading,
        subtitle: source.subtitle,
        story: source.story,
        earningReason: source.earningReason,
        personalGoal: source.personalGoal,
        motivation: source.motivation,
        quote: source.quote,
        imageMediaId: source.imageMediaId,
        draft: null,
        draftSavedAt: null,
        publishedAt: now,
        updatedAt: now,
      })
      .where(eq(purposeContent.id, 1));

    if (row.imageMediaId && row.imageMediaId !== source.imageMediaId) {
      await deleteMediaIfUnused(row.imageMediaId);
    }

    return jsonOk({ message: "Published. The homepage now shows this version.", published: source });
  } catch (error) {
    return serverError(error, "Could not save the story.");
  }
}
