import { getMediaRow } from "@/lib/media";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const mediaId = Number(id);

  if (!Number.isInteger(mediaId) || mediaId <= 0) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const row = await getMediaRow(mediaId);
    if (!row) return new Response("Not found", { status: 404 });

    const bytes = Uint8Array.from(Buffer.from(row.data, "base64"));
    const blob = new Blob([bytes], { type: row.mimeType });

    return new Response(blob, {
      headers: {
        "Content-Type": row.mimeType,
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "Content-Disposition": `inline; filename="${row.filename.replace(/["\\]/g, "")}"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[media] read failed", error);
    return new Response("Server error", { status: 500 });
  }
}
