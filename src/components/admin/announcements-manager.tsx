"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { adminRequest, errorMessage } from "@/components/admin/api-client";
import { ImagePicker } from "@/components/admin/image-picker";
import { useToast } from "@/components/admin/toast-provider";
import { Spinner, Toggle } from "@/components/admin/ui";

export type AnnouncementItem = {
  id: number;
  title: string;
  body: string;
  pinned: boolean;
  published: boolean;
  imageMediaId: number | null;
  createdLabel: string;
};

function AnnouncementCard({
  item,
  onChanged,
  isFirst,
  isLast,
}: {
  item: AnnouncementItem;
  onChanged: () => void;
  isFirst: boolean;
  isLast: boolean;
}) {
  const { push } = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [title, setTitle] = useState(item.title);
  const [body, setBody] = useState(item.body);
  const [pinned, setPinned] = useState(item.pinned);
  const [published, setPublished] = useState(item.published);
  const [imageMediaId, setImageMediaId] = useState<number | null>(item.imageMediaId);

  async function patch(payload: Record<string, unknown>, key: string, fallback: string) {
    setBusy(key);
    try {
      const result = await adminRequest<{ message?: string }>(
        `/api/admin/announcements/${item.id}`,
        "PATCH",
        payload,
      );
      push(result.message ?? fallback);
      onChanged();
      return true;
    } catch (error) {
      push(errorMessage(error), "error");
      return false;
    } finally {
      setBusy(null);
    }
  }

  function openEditor() {
    setTitle(item.title);
    setBody(item.body);
    setPinned(item.pinned);
    setPublished(item.published);
    setImageMediaId(item.imageMediaId);
    setEditing(true);
  }

  async function saveEdit() {
    const ok = await patch(
      { title, body, pinned, published, imageMediaId },
      "save",
      "Announcement updated.",
    );
    if (ok) setEditing(false);
  }

  async function remove() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      window.setTimeout(() => setConfirmDelete(false), 5000);
      return;
    }
    setBusy("delete");
    try {
      const result = await adminRequest<{ message?: string }>(
        `/api/admin/announcements/${item.id}`,
        "DELETE",
      );
      push(result.message ?? "Announcement deleted.");
      onChanged();
    } catch (error) {
      push(errorMessage(error), "error");
    } finally {
      setBusy(null);
      setConfirmDelete(false);
    }
  }

  return (
    <article className={`card p-5 ${item.pinned ? "ring-1 ring-accent-deep/40" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {item.pinned ? (
              <span className="chip border-accent-deep/30 bg-accent/30 text-accent-ink">
                <Pin className="size-3.5" strokeWidth={2.2} />
                Pinned
              </span>
            ) : null}
            <span
              className={`chip ${item.published ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-line-strong bg-white text-ink-faint"}`}
            >
              {item.published ? "Published" : "Hidden"}
            </span>
            <span className="text-[12px] text-ink-faint">{item.createdLabel}</span>
          </div>

          {!editing ? (
            <>
              <h3 className="mt-3 font-display text-[1.15rem] font-semibold leading-snug tracking-[-0.02em] text-ink">
                {item.title}
              </h3>
              {item.body ? (
                <p className="mt-2 max-w-2xl whitespace-pre-line text-[14px] leading-6 text-ink-soft">
                  {item.body}
                </p>
              ) : null}
              {item.imageMediaId ? (
                <div className="mt-3 w-full max-w-xs overflow-hidden rounded-xl border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/media/${item.imageMediaId}`}
                    alt=""
                    className="h-32 w-full object-cover"
                  />
                </div>
              ) : null}
            </>
          ) : null}
        </div>

        {!editing ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => patch({ action: "move", direction: "up" }, "up", "Order updated.")}
              disabled={busy !== null || isFirst}
              className="btn-ghost btn-sm px-2.5"
              aria-label="Move up"
            >
              {busy === "up" ? <Spinner /> : <ArrowUp className="size-3.5" strokeWidth={2.4} />}
            </button>
            <button
              type="button"
              onClick={() => patch({ action: "move", direction: "down" }, "down", "Order updated.")}
              disabled={busy !== null || isLast}
              className="btn-ghost btn-sm px-2.5"
              aria-label="Move down"
            >
              {busy === "down" ? <Spinner /> : <ArrowDown className="size-3.5" strokeWidth={2.4} />}
            </button>
            <button
              type="button"
              onClick={() =>
                patch({ pinned: !item.pinned }, "pin", item.pinned ? "Unpinned." : "Pinned.")
              }
              disabled={busy !== null}
              className="btn-ghost btn-sm"
            >
              {busy === "pin" ? (
                <Spinner />
              ) : item.pinned ? (
                <PinOff className="size-3.5" strokeWidth={2.2} />
              ) : (
                <Pin className="size-3.5" strokeWidth={2.2} />
              )}
              {item.pinned ? "Unpin" : "Pin"}
            </button>
            <button
              type="button"
              onClick={() =>
                patch(
                  { published: !item.published },
                  "publish",
                  item.published ? "Hidden from the homepage." : "Published.",
                )
              }
              disabled={busy !== null}
              className="btn-ghost btn-sm"
            >
              {busy === "publish" ? (
                <Spinner />
              ) : item.published ? (
                <EyeOff className="size-3.5" strokeWidth={2.2} />
              ) : (
                <Eye className="size-3.5" strokeWidth={2.2} />
              )}
              {item.published ? "Unpublish" : "Publish"}
            </button>
            <button type="button" onClick={openEditor} className="btn-ghost btn-sm">
              <Pencil className="size-3.5" strokeWidth={2.2} />
              Edit
            </button>
            <button
              type="button"
              onClick={remove}
              disabled={busy !== null}
              className={confirmDelete ? "btn-danger btn-sm" : "btn-ghost btn-sm"}
            >
              {busy === "delete" ? <Spinner /> : <Trash2 className="size-3.5" strokeWidth={2.2} />}
              {confirmDelete ? "Tap again" : "Delete"}
            </button>
          </div>
        ) : null}
      </div>

      {editing ? (
        <div className="mt-5 space-y-4 border-t border-line pt-5">
          <label className="block">
            <span className="label">Title</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={140}
              className="field"
            />
          </label>
          <label className="block">
            <span className="label">Message</span>
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={5}
              maxLength={4000}
              className="field resize-y leading-7"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3">
              <Toggle checked={pinned} onChange={setPinned} label="Pin this announcement" hint="Pinned items are shown first on the homepage." />
              <Toggle checked={published} onChange={setPublished} label="Published" hint="Unpublished announcements stay private." />
            </div>
            <ImagePicker
              mediaId={imageMediaId}
              onChange={setImageMediaId}
              label="Image (optional)"
              hint="Shown under the announcement text."
              shape="wide"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={saveEdit} disabled={busy !== null} className="btn-primary btn-sm">
              {busy === "save" ? <Spinner /> : <Save className="size-3.5" strokeWidth={2.2} />}
              Save changes
            </button>
            <button type="button" onClick={() => setEditing(false)} className="btn-ghost btn-sm">
              <X className="size-3.5" strokeWidth={2.2} />
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </article>
  );
}

export function AnnouncementsManager({ items }: { items: AnnouncementItem[] }) {
  const router = useRouter();
  const { push } = useToast();

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [published, setPublished] = useState(true);
  const [imageMediaId, setImageMediaId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  async function create() {
    if (!title.trim()) {
      push("Give the announcement a title first.", "error");
      return;
    }
    setBusy(true);
    try {
      const result = await adminRequest<{ message?: string }>("/api/admin/announcements", "POST", {
        title,
        body,
        pinned,
        published,
        imageMediaId,
      });
      push(result.message ?? "Announcement created.");
      setTitle("");
      setBody("");
      setPinned(false);
      setPublished(true);
      setImageMediaId(null);
      router.refresh();
    } catch (error) {
      push(errorMessage(error), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-ink">
          New announcement
        </h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
          <div className="space-y-4">
            <label className="block">
              <span className="label">Title</span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={140}
                placeholder="Hour 6 update: first payments logged"
                className="field"
              />
            </label>
            <label className="block">
              <span className="label">Message</span>
              <textarea
                value={body}
                onChange={(event) => setBody(event.target.value)}
                rows={5}
                maxLength={4000}
                placeholder="What happened? Keep it short and factual."
                className="field resize-y leading-7"
              />
            </label>
          </div>
          <div className="space-y-3">
            <Toggle checked={pinned} onChange={setPinned} label="Pin to top" hint="Pinned announcements appear first." />
            <Toggle checked={published} onChange={setPublished} label="Publish immediately" />
            <ImagePicker
              mediaId={imageMediaId}
              onChange={setImageMediaId}
              label="Image (optional)"
              shape="wide"
            />
          </div>
        </div>
        <button type="button" onClick={create} disabled={busy} className="btn-primary btn-sm mt-5">
          {busy ? <Spinner /> : <Plus className="size-4" strokeWidth={2.4} />}
          Create announcement
        </button>
      </section>

      <div className="space-y-4">
        {items.length === 0 ? (
          <div className="card p-8 text-center">
            <p className="text-[14px] text-ink-soft">
              No announcements yet. Create your first one above — it will appear on the homepage
              straight away if it is published.
            </p>
          </div>
        ) : (
          items.map((item, index) => (
            <AnnouncementCard
              key={item.id}
              item={item}
              isFirst={index === 0}
              isLast={index === items.length - 1}
              onChanged={() => router.refresh()}
            />
          ))
        )}
      </div>
    </div>
  );
}
