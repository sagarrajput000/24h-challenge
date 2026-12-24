"use client";

import { useState } from "react";
import { Check, Copy, Info, QrCode, ShieldCheck } from "lucide-react";

type Props = {
  upiId: string;
  instructions: string;
  qrUrl: string | null;
  siteName: string;
};

export function PaymentCard({ upiId, instructions, qrUrl, siteName }: Props) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!upiId) return;
    try {
      await navigator.clipboard.writeText(upiId);
    } catch {
      const area = document.createElement("textarea");
      area.value = upiId;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy");
      } catch {
        /* clipboard unavailable */
      }
      document.body.removeChild(area);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  const lines = instructions
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="card overflow-hidden">
      <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[260px_1fr] lg:gap-10">
        <div>
          <div className="mx-auto aspect-square w-full max-w-[260px] overflow-hidden rounded-2xl border border-line bg-canvas/60 p-3">
            {qrUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrUrl}
                alt="Payment QR code uploaded by the challenge owner"
                className="size-full rounded-xl object-contain"
                loading="lazy"
                decoding="async"
              />
            ) : (
              <div className="flex size-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong bg-white/60 px-4 text-center">
                <QrCode className="size-7 text-ink-faint" strokeWidth={1.8} />
                <p className="text-[13px] font-medium leading-5 text-ink-soft">
                  No QR code has been uploaded yet.
                </p>
              </div>
            )}
          </div>
          <p className="mx-auto mt-3 max-w-[260px] text-center text-[12px] leading-5 text-ink-faint">
            {qrUrl
              ? "This is the exact QR image uploaded by me in the dashboard."
              : "This site never generates a QR code — I upload my own from the dashboard."}
          </p>
        </div>

        <div>
          <span className="eyebrow">
            <ShieldCheck className="size-3.5" strokeWidth={2.2} />
            Support
          </span>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[2.1rem]">
            Send a payment
          </h2>
          <p className="mt-3 max-w-xl text-[15px] leading-7 text-ink-soft">
            Every contribution goes straight into the running total on this page. Nothing is
            mandatory — thank you for being here either way.
          </p>

          {upiId ? (
            <div className="mt-6">
              <span className="label">UPI ID</span>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <code className="flex-1 truncate rounded-xl border border-line-strong bg-canvas/60 px-4 py-3 font-mono text-[15px] text-ink">
                  {upiId}
                </code>
                <button type="button" onClick={handleCopy} className="btn-primary btn-sm shrink-0 sm:px-4">
                  {copied ? (
                    <>
                      <Check className="size-4" strokeWidth={2.4} />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="size-4" strokeWidth={2.2} />
                      Copy UPI ID
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-6 rounded-xl border border-dashed border-line-strong bg-canvas/50 px-4 py-3 text-[14px] text-ink-soft">
              No UPI ID has been published yet.
            </p>
          )}

          {lines.length > 0 ? (
            <div className="mt-7">
              <span className="label">How it works</span>
              <ol className="space-y-2.5">
                {lines.map((line, index) => (
                  <li key={index} className="flex gap-3 text-[14px] leading-6 text-ink-soft">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent/40 text-[11px] font-bold text-accent-ink">
                      {index + 1}
                    </span>
                    {line}
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          <div className="mt-7 flex gap-3 rounded-2xl border border-line bg-accent-soft/70 p-4">
            <Info className="mt-0.5 size-4 shrink-0 text-accent-ink" strokeWidth={2.2} />
            <p className="text-[13px] leading-6 text-ink-soft">
              <span className="font-semibold text-ink">Please note:</span> payments are voluntary and
              are <span className="font-semibold text-ink">not verified automatically</span>. {siteName}{" "}
              does not process payments, does not generate QR codes and does not issue receipts. I
              record each contribution by hand, so the total may take a little time to update. If you
              send money by mistake, contact me and I will sort it out.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
