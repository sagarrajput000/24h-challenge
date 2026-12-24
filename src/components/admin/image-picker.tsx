"use client";

import { useRef, useState } from "react";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { adminUpload, errorMessage } from "@/components/admin/api-client";
import { useToast } from "@/components/admin/toast-provider";
import { Spinner } from "@/components/admin/ui";

type Props = {
  mediaId: number | null;
  onChange: (mediaId: number | null) => void;
  label?: string;
  hint?: string;
  shape?: "square" | "wide";
};

/** Uploads an image to the media library and reports the new media id to the parent form. */
export function ImagePicker({ mediaId, onChange, label, hint, shape = "square" }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { push } = useToast();
  const [busy, setBusy] = useState(false);

  const url = mediaId ? `/api/media/${mediaId}` : null;

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const result = await adminUpload<{ media: { id: number; url: string } }>(
        "/api/admin/media",
        form,
      );
      onChange(result.media.id);
      push("Image uploaded. Save or publish to make it live.");
    } catch (error) {
      push(errorMessage(error), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {label ? <span className="label">{label}</span> : null}

      <div
        className={`relative overflow-hidden rounded-2xl border border-line bg-canvas/60 ${
          shape === "square" ? "aspect-square w-full max-w-[220px]" : "aspect-[16/9] w-full"
        }`}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt="Selected upload"
            className={`size-full ${shape === "square" ? "object-contain p-3" : "object-cover"}`}
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 border border-dashed border-line-strong px-4 text-center">
            <ImagePlus className="size-6 text-ink-faint" strokeWidth={1.8} />
            <p className="text-[12px] leading-5 text-ink-faint">No image selected</p>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="btn-ghost btn-sm"
        >
          {busy ? <Spinner /> : <Upload className="size-3.5" strokeWidth={2.2} />}
          {url ? "Replace image" : "Upload image"}
        </button>
        {url ? (
          <button
            type="button"
            onClick={() => onChange(null)}
            disabled={busy}
            className="btn-ghost btn-sm text-red-700 hover:bg-red-50"
          >
            <Trash2 className="size-3.5" strokeWidth={2.2} />
            Remove
          </button>
        ) : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleFile}
      />

      {hint ? <p className="mt-2 text-[12px] leading-5 text-ink-faint">{hint}</p> : null}
    </div>
  );
}
