"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Info, QrCode, Save, Trash2, Upload } from "lucide-react";
import { adminRequest, adminUpload, errorMessage } from "@/components/admin/api-client";
import { useToast } from "@/components/admin/toast-provider";
import { Spinner, Toggle } from "@/components/admin/ui";

type Props = {
  enabled: boolean;
  upiId: string;
  instructions: string;
  qrMediaId: number | null;
  updatedAtLabel: string;
};

export function QrManager({ enabled, upiId, instructions, qrMediaId, updatedAtLabel }: Props) {
  const router = useRouter();
  const { push } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);

  const [enabledState, setEnabledState] = useState(enabled);
  const [upi, setUpi] = useState(upiId);
  const [text, setText] = useState(instructions);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const qrUrl = qrMediaId ? `/api/media/${qrMediaId}` : null;

  async function saveDetails() {
    setBusy("save");
    try {
      const result = await adminRequest<{ message?: string }>("/api/admin/payment", "POST", {
        action: "update",
        enabled: enabledState,
        upiId: upi,
        instructions: text,
      });
      push(result.message ?? "Payment settings saved.");
      router.refresh();
    } catch (error) {
      push(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  async function uploadQr(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setBusy("upload");
    try {
      const form = new FormData();
      form.append("intent", "upload");
      form.append("file", file);
      const result = await adminUpload<{ message?: string }>("/api/admin/payment", form);
      push(result.message ?? "QR code saved.");
      router.refresh();
    } catch (error) {
      push(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  async function removeQr() {
    if (!confirmRemove) {
      setConfirmRemove(true);
      window.setTimeout(() => setConfirmRemove(false), 5000);
      return;
    }

    setBusy("remove");
    try {
      const form = new FormData();
      form.append("intent", "remove");
      const result = await adminUpload<{ message?: string }>("/api/admin/payment", form);
      push(result.message ?? "QR code removed.");
      setConfirmRemove(false);
      router.refresh();
    } catch (error) {
      push(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      <section className="card p-6">
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          <div>
            <div className="aspect-square w-full max-w-[240px] overflow-hidden rounded-2xl border border-line bg-canvas/60 p-3">
              {qrUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrUrl}
                  alt="Uploaded payment QR code"
                  className="size-full rounded-xl object-contain"
                />
              ) : (
                <div className="flex size-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong bg-white/60 px-4 text-center">
                  <QrCode className="size-7 text-ink-faint" strokeWidth={1.8} />
                  <p className="text-[13px] font-medium leading-5 text-ink-soft">
                    No QR code uploaded
                  </p>
                </div>
              )}
            </div>
          </div>

          <div>
            <h2 className="font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-ink">
              Payment QR code
            </h2>
            <p className="mt-1.5 max-w-xl text-[13px] leading-6 text-ink-soft">
              Upload the QR image exported from your own UPI app. This website never generates a QR
              code and never edits the one you upload &mdash; visitors see exactly this image, or
              nothing at all.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={busy !== null}
                className="btn-primary btn-sm"
              >
                {busy === "upload" ? <Spinner /> : <Upload className="size-3.5" strokeWidth={2.2} />}
                {qrUrl ? "Replace QR" : "Upload QR"}
              </button>
              {qrUrl ? (
                <button
                  type="button"
                  onClick={removeQr}
                  disabled={busy !== null}
                  className={confirmRemove ? "btn-danger btn-sm" : "btn-ghost btn-sm"}
                >
                  {busy === "remove" ? <Spinner /> : <Trash2 className="size-3.5" strokeWidth={2.2} />}
                  {confirmRemove ? "Tap again to remove" : "Remove QR"}
                </button>
              ) : null}
            </div>

            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={uploadQr}
            />

            <p className="mt-3 text-[12px] leading-5 text-ink-faint">
              PNG, JPG or WEBP · up to 4 MB · square images look best (recommended 600×600).
            </p>
          </div>
        </div>
      </section>

      <section className="card p-6">
        <h2 className="font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-ink">
          Payment details
        </h2>
        <p className="mt-1.5 text-[13px] leading-6 text-ink-soft">
          Last updated {updatedAtLabel}. Changes appear on the homepage as soon as you save.
        </p>

        <div className="mt-5 space-y-4">
          <Toggle
            checked={enabledState}
            onChange={setEnabledState}
            label="Show the payment section on the homepage"
            hint="Turn this off to hide the QR, UPI ID and instructions from visitors."
          />

          <label className="block">
            <span className="label">UPI ID</span>
            <input
              value={upi}
              onChange={(event) => setUpi(event.target.value)}
              placeholder="yourname@bank"
              maxLength={120}
              className="field font-mono"
              autoComplete="off"
              spellCheck={false}
            />
            <span className="mt-1.5 block text-[12px] leading-5 text-ink-faint">
              Leave empty to hide the UPI ID. Visitors can copy it with one tap.
            </span>
          </label>

          <label className="block">
            <span className="label">Payment instructions</span>
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={7}
              maxLength={1500}
              className="field resize-y leading-7"
              placeholder="One instruction per line. They are shown as a numbered list."
            />
            <span className="mt-1.5 block text-[12px] leading-5 text-ink-faint">
              One step per line. Keep the note that payments are voluntary and not automatically
              verified.
            </span>
          </label>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={saveDetails}
              disabled={busy !== null}
              className="btn-primary btn-sm"
            >
              {busy === "save" ? <Spinner /> : <Save className="size-3.5" strokeWidth={2.2} />}
              Save payment details
            </button>
          </div>
        </div>
      </section>

      <div className="flex gap-3 rounded-2xl border border-line bg-accent-soft/60 p-4">
        <Info className="mt-0.5 size-4 shrink-0 text-accent-ink" strokeWidth={2.2} />
        <p className="text-[13px] leading-6 text-ink-soft">
          <span className="font-semibold text-ink">Honesty note:</span> the public page states that
          payments are voluntary and are not verified automatically. Never upload a QR code that is
          not yours, and never present the collected total as a payment gateway balance.
        </p>
      </div>
    </div>
  );
}
