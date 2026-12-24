"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Palette, Save } from "lucide-react";
import { adminRequest, errorMessage } from "@/components/admin/api-client";
import { useToast } from "@/components/admin/toast-provider";
import { Spinner } from "@/components/admin/ui";
import { ACCENT_PRESETS, accentScale } from "@/lib/color";

export type WebsiteFormValues = {
  siteName: string;
  heroEyebrow: string;
  heroHeading: string;
  heroDescription: string;
  aboutTitle: string;
  aboutBody: string;
  footerNote: string;
  contactEmail: string;
  contactPhone: string;
  socialInstagram: string;
  socialX: string;
  socialYoutube: string;
  socialLinkedin: string;
  accentColor: string;
};

const SOCIAL_FIELDS: Array<{ key: keyof WebsiteFormValues; label: string; placeholder: string }> = [
  { key: "socialInstagram", label: "Instagram URL", placeholder: "https://instagram.com/yourhandle" },
  { key: "socialX", label: "X / Twitter URL", placeholder: "https://x.com/yourhandle" },
  { key: "socialYoutube", label: "YouTube URL", placeholder: "https://youtube.com/@yourchannel" },
  { key: "socialLinkedin", label: "LinkedIn URL", placeholder: "https://linkedin.com/in/yourprofile" },
];

export function WebsiteForm({ initial }: { initial: WebsiteFormValues }) {
  const router = useRouter();
  const { push } = useToast();
  const [form, setForm] = useState<WebsiteFormValues>(initial);
  const [busy, setBusy] = useState(false);

  const set = (key: keyof WebsiteFormValues, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const scale = accentScale(form.accentColor);

  async function save() {
    setBusy(true);
    try {
      const result = await adminRequest<{ message?: string }>("/api/admin/website", "POST", form);
      push(result.message ?? "Website settings saved.");
      router.refresh();
    } catch (error) {
      push(errorMessage(error), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <section
        className="card overflow-hidden p-5 sm:p-6"
        style={
          {
            "--color-accent": scale.accent,
            "--color-accent-deep": scale.accentDeep,
            "--color-accent-soft": scale.accentSoft,
            "--color-accent-ink": scale.accentInk,
          } as React.CSSProperties
        }
      >
        <span className="eyebrow">Live preview</span>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="chip border-accent-deep/40 bg-accent text-accent-ink">LIVE</span>
          {form.heroEyebrow ? (
            <span className="text-[12px] uppercase tracking-[0.14em] text-ink-faint">
              {form.heroEyebrow}
            </span>
          ) : null}
        </div>
        <p className="mt-4 font-display text-3xl font-semibold leading-[1.02] tracking-[-0.03em] text-ink sm:text-[2.6rem]">
          {form.heroHeading || "Your headline"}
        </p>
        {form.heroDescription ? (
          <p className="mt-3 max-w-2xl text-[14px] leading-6 text-ink-soft">{form.heroDescription}</p>
        ) : null}
        <div className="mt-5 flex items-center gap-3">
          <span className="btn-accent btn-sm pointer-events-none">Support the challenge</span>
          <span className="h-2.5 w-32 overflow-hidden rounded-full bg-canvas-deep">
            <span className="block h-full w-2/3 rounded-full bg-accent" />
          </span>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-ink">
          Branding &amp; hero
        </h2>
        <div className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label">Website name</span>
              <input
                value={form.siteName}
                onChange={(event) => set("siteName", event.target.value)}
                maxLength={80}
                className="field"
              />
            </label>
            <label className="block">
              <span className="label">Hero eyebrow (small text above the heading)</span>
              <input
                value={form.heroEyebrow}
                onChange={(event) => set("heroEyebrow", event.target.value)}
                maxLength={120}
                className="field"
              />
            </label>
          </div>
          <label className="block">
            <span className="label">Hero heading</span>
            <input
              value={form.heroHeading}
              onChange={(event) => set("heroHeading", event.target.value)}
              maxLength={120}
              className="field font-display text-[17px]"
            />
          </label>
          <label className="block">
            <span className="label">Hero description</span>
            <textarea
              value={form.heroDescription}
              onChange={(event) => set("heroDescription", event.target.value)}
              rows={3}
              maxLength={600}
              className="field resize-y leading-7"
            />
          </label>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-ink">
          About section
        </h2>
        <div className="mt-4 space-y-4">
          <label className="block">
            <span className="label">About title</span>
            <input
              value={form.aboutTitle}
              onChange={(event) => set("aboutTitle", event.target.value)}
              maxLength={140}
              className="field"
            />
          </label>
          <label className="block">
            <span className="label">About text</span>
            <textarea
              value={form.aboutBody}
              onChange={(event) => set("aboutBody", event.target.value)}
              rows={6}
              maxLength={4000}
              className="field resize-y leading-7"
            />
            <span className="mt-1.5 block text-[12px] leading-5 text-ink-faint">
              Leave a blank line between paragraphs.
            </span>
          </label>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-ink">
          Footer &amp; contact
        </h2>
        <div className="mt-4 space-y-4">
          <label className="block">
            <span className="label">Footer note</span>
            <input
              value={form.footerNote}
              onChange={(event) => set("footerNote", event.target.value)}
              maxLength={300}
              className="field"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label">Contact email</span>
              <input
                value={form.contactEmail}
                onChange={(event) => set("contactEmail", event.target.value)}
                maxLength={160}
                className="field"
                placeholder="hello@example.com"
              />
            </label>
            <label className="block">
              <span className="label">Contact phone</span>
              <input
                value={form.contactPhone}
                onChange={(event) => set("contactPhone", event.target.value)}
                maxLength={60}
                className="field"
                placeholder="+91 90000 00000"
              />
            </label>
          </div>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-ink">
          Social links
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {SOCIAL_FIELDS.map((field) => (
            <label key={field.key} className="block">
              <span className="label">{field.label}</span>
              <input
                value={form[field.key]}
                onChange={(event) => set(field.key, event.target.value)}
                maxLength={300}
                className="field"
                placeholder={field.placeholder}
              />
            </label>
          ))}
        </div>
        <p className="mt-3 text-[12px] leading-5 text-ink-faint">
          Empty links are hidden from the footer.
        </p>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-ink">
          <Palette className="size-4" strokeWidth={2.2} />
          Accent colour
        </h2>
        <p className="mt-1.5 text-[13px] leading-6 text-ink-soft">
          Used for the progress bar, badges, buttons and highlights across the public site.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {ACCENT_PRESETS.map((preset) => (
            <button
              key={preset.hex}
              type="button"
              onClick={() => set("accentColor", preset.hex)}
              aria-label={preset.name}
              className={`size-10 rounded-full border-2 transition ${
                form.accentColor.toLowerCase() === preset.hex ? "border-ink" : "border-line"
              }`}
              style={{ backgroundColor: preset.hex }}
            />
          ))}
          <label className="flex items-center gap-2 rounded-full border border-line-strong bg-white px-3 py-2 text-[13px] font-medium text-ink-soft">
            <input
              type="color"
              value={form.accentColor}
              onChange={(event) => set("accentColor", event.target.value)}
              className="size-6 cursor-pointer rounded border-0 bg-transparent p-0"
              aria-label="Custom accent colour"
            />
            {form.accentColor}
          </label>
        </div>
      </section>

      <div className="sticky bottom-4 z-30 flex items-center justify-between gap-3 rounded-2xl border border-line bg-white/95 px-4 py-3 shadow-lift backdrop-blur">
        <p className="text-[13px] font-medium text-ink-soft">
          Changes go live the moment you save.
        </p>
        <button type="button" onClick={save} disabled={busy} className="btn-primary btn-sm">
          {busy ? <Spinner /> : <Save className="size-3.5" strokeWidth={2.2} />}
          Save website settings
        </button>
      </div>
    </div>
  );
}
