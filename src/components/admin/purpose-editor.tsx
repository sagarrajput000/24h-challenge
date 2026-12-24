"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, Save, Send, Undo2 } from "lucide-react";
import { adminRequest, errorMessage } from "@/components/admin/api-client";
import { ImagePicker } from "@/components/admin/image-picker";
import { useToast } from "@/components/admin/toast-provider";
import { Spinner, Toggle } from "@/components/admin/ui";
import { PurposeView } from "@/components/public/purpose-view";
import type { PurposeFields } from "@/db/schema";

type Props = {
  published: PurposeFields;
  draft: PurposeFields | null;
  visible: boolean;
  publishedAtLabel: string | null;
  draftSavedAtLabel: string | null;
};

export function PurposeEditor({
  published,
  draft,
  visible,
  publishedAtLabel,
  draftSavedAtLabel,
}: Props) {
  const router = useRouter();
  const { push } = useToast();

  const [fields, setFields] = useState<PurposeFields>(draft ?? published);
  const [visibleState, setVisibleState] = useState(visible);
  const [showPreview, setShowPreview] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const update = (patch: Partial<PurposeFields>) =>
    setFields((prev) => ({ ...prev, ...patch }));

  const dirty = JSON.stringify(fields) !== JSON.stringify(published);

  async function saveDraft() {
    setBusy("draft");
    try {
      const result = await adminRequest<{ message?: string }>("/api/admin/purpose", "POST", {
        action: "saveDraft",
        fields,
      });
      push(result.message ?? "Draft saved.");
      router.refresh();
    } catch (error) {
      push(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  async function publish() {
    setBusy("publish");
    try {
      const result = await adminRequest<{ message?: string; published?: PurposeFields }>(
        "/api/admin/purpose",
        "POST",
        { action: "publish", fields },
      );
      if (result.published) setFields(result.published);
      push(result.message ?? "Published.");
      router.refresh();
    } catch (error) {
      push(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  async function discardDraft() {
    setBusy("discard");
    try {
      const result = await adminRequest<{ message?: string }>("/api/admin/purpose", "POST", {
        action: "discardDraft",
      });
      setFields(published);
      push(result.message ?? "Draft discarded.");
      router.refresh();
    } catch (error) {
      push(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  async function toggleVisibility(next: boolean) {
    setVisibleState(next);
    setBusy("visibility");
    try {
      const result = await adminRequest<{ message?: string }>("/api/admin/purpose", "POST", {
        action: "setVisibility",
        visible: next,
      });
      push(result.message ?? "Updated.");
      router.refresh();
    } catch (error) {
      setVisibleState(!next);
      push(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      <section className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-ink">
              Publishing
            </h2>
            <p className="mt-1.5 max-w-xl text-[13px] leading-6 text-ink-soft">
              {draft
                ? `Draft saved ${draftSavedAtLabel ?? ""} — visitors still see the last published version.`
                : publishedAtLabel
                  ? `Live version published ${publishedAtLabel}.`
                  : "Nothing published yet. Write your story and hit Publish."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowPreview((prev) => !prev)}
              className="btn-ghost btn-sm"
            >
              {showPreview ? (
                <EyeOff className="size-3.5" strokeWidth={2.2} />
              ) : (
                <Eye className="size-3.5" strokeWidth={2.2} />
              )}
              {showPreview ? "Hide preview" : "Preview"}
            </button>
            <button
              type="button"
              onClick={saveDraft}
              disabled={busy !== null}
              className="btn-ghost btn-sm"
            >
              {busy === "draft" ? <Spinner /> : <Save className="size-3.5" strokeWidth={2.2} />}
              Save draft
            </button>
            <button
              type="button"
              onClick={publish}
              disabled={busy !== null}
              className="btn-primary btn-sm"
            >
              {busy === "publish" ? <Spinner /> : <Send className="size-3.5" strokeWidth={2.2} />}
              Publish
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <Toggle
            checked={visibleState}
            onChange={toggleVisibility}
            label="Show this section on the homepage"
            hint="Hide it any time without deleting your text."
            disabled={busy === "visibility"}
          />
          <div className="flex flex-col justify-center gap-2 rounded-2xl border border-line bg-canvas/50 px-4 py-3">
            <p className="text-[13px] font-medium text-ink">
              {dirty ? "You have unsaved changes." : "Everything matches the published version."}
            </p>
            {draft ? (
              <button
                type="button"
                onClick={discardDraft}
                disabled={busy !== null}
                className="btn-ghost btn-sm w-fit"
              >
                {busy === "discard" ? <Spinner /> : <Undo2 className="size-3.5" strokeWidth={2.2} />}
                Discard saved draft
              </button>
            ) : (
              <p className="text-[12px] text-ink-faint">
                Saving a draft never changes the public page until you publish.
              </p>
            )}
          </div>
        </div>
      </section>

      {showPreview ? (
        <section className="rounded-3xl border border-dashed border-accent-deep/50 bg-white p-6 sm:p-8">
          <span className="chip mb-6 border-accent-deep/30 bg-accent/25 text-accent-ink">
            Preview · only you can see this
          </span>
          <PurposeView
            fields={fields}
            imageUrl={fields.imageMediaId ? `/api/media/${fields.imageMediaId}` : null}
          />
        </section>
      ) : null}

      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-ink">
          Section heading
        </h2>
        <div className="mt-4 space-y-4">
          <label className="block">
            <span className="label">Heading</span>
            <input
              value={fields.heading}
              onChange={(event) => update({ heading: event.target.value })}
              maxLength={140}
              className="field"
              placeholder="Why am I earning this?"
            />
          </label>
          <label className="block">
            <span className="label">Subtitle</span>
            <input
              value={fields.subtitle}
              onChange={(event) => update({ subtitle: event.target.value })}
              maxLength={240}
              className="field"
              placeholder="One line that sets the tone for the section."
            />
          </label>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-ink">
          My story
        </h2>
        <p className="mt-1.5 text-[13px] leading-6 text-ink-soft">
          This is the only place your story is written &mdash; nothing is ever auto-generated. Leave
          a blank line between paragraphs.
        </p>
        <div className="mt-4 grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
          <label className="block">
            <span className="label">Personal story</span>
            <textarea
              value={fields.story}
              onChange={(event) => update({ story: event.target.value })}
              rows={12}
              maxLength={6000}
              className="field resize-y leading-7"
              placeholder="Why I started this challenge, what led up to it and what these 24 hours mean to me."
            />
          </label>

          <ImagePicker
            mediaId={fields.imageMediaId}
            onChange={(mediaId) => update({ imageMediaId: mediaId })}
            label="Supporting image (optional)"
            hint="A photo that belongs with your story. Portrait or square crops work best."
            shape="wide"
          />
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-ink">
          Reasons, goal and motivation
        </h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <label className="block">
            <span className="label">Why I want to earn this</span>
            <textarea
              value={fields.earningReason}
              onChange={(event) => update({ earningReason: event.target.value })}
              rows={7}
              maxLength={2400}
              className="field resize-y leading-7"
              placeholder="What the ₹5,000 is actually for."
            />
          </label>
          <label className="block">
            <span className="label">What I want to achieve</span>
            <textarea
              value={fields.personalGoal}
              onChange={(event) => update({ personalGoal: event.target.value })}
              rows={7}
              maxLength={2400}
              className="field resize-y leading-7"
              placeholder="What reaching the target unlocks for me."
            />
          </label>
          <label className="block">
            <span className="label">My motivation</span>
            <textarea
              value={fields.motivation}
              onChange={(event) => update({ motivation: event.target.value })}
              rows={7}
              maxLength={2400}
              className="field resize-y leading-7"
              placeholder="What keeps me going when it gets hard."
            />
          </label>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-ink">
          Highlighted quote
        </h2>
        <label className="mt-4 block">
          <span className="label">Quote</span>
          <textarea
            value={fields.quote}
            onChange={(event) => update({ quote: event.target.value })}
            rows={3}
            maxLength={400}
            className="field resize-y font-display text-[17px] leading-7"
            placeholder="My reason in one line."
          />
        </label>
      </section>

      <div className="sticky bottom-4 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white/95 px-4 py-3 shadow-lift backdrop-blur">
        <p className="text-[13px] font-medium text-ink-soft">
          {dirty ? "Unsaved changes in this form." : "No unsaved changes."}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={saveDraft}
            disabled={busy !== null}
            className="btn-ghost btn-sm"
          >
            {busy === "draft" ? <Spinner /> : <Save className="size-3.5" strokeWidth={2.2} />}
            Save draft
          </button>
          <button
            type="button"
            onClick={publish}
            disabled={busy !== null}
            className="btn-primary btn-sm"
          >
            {busy === "publish" ? <Spinner /> : <Send className="size-3.5" strokeWidth={2.2} />}
            Publish to homepage
          </button>
        </div>
      </div>
    </div>
  );
}
