import { jsonError, jsonOk, requireAdminRequest, serverError } from "@/lib/api";
import { saveUploadedImage } from "@/lib/media";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const guard = await requireAdminRequest(req, "media", 30, 60_000);
  if (!guard.admin) return guard.response;

  try {
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return jsonError("Could not read the upload. Please try again.", 400);
    }

    const file = form.get("file");
    if (!(file instanceof File)) return jsonError("No image was received.", 400);

    const result = await saveUploadedImage(file);
    if (!result.ok) return jsonError(result.error, 400);

    return jsonOk({
      media: {
        id: result.id,
        url: result.url,
        filename: result.filename,
        sizeBytes: result.sizeBytes,
      },
    });
  } catch (error) {
    return serverError(error, "Upload failed. Please try again.");
  }
}
