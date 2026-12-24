"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { adminRequest, errorMessage } from "@/components/admin/api-client";
import { useToast } from "@/components/admin/toast-provider";
import { Spinner } from "@/components/admin/ui";

export type TimelineItem = {
  id: number;
  title: string;
  description: string;
  eventDate: string | null;
  dateLabel: string;
  displayDate: string;
};

function TimelineCard({
  item,
  isFirst,
  isLast,
  onChanged,
}: {
  item: TimelineItem;
  isFirst: boolean;
  isLast: boolean;
  onChanged: () => void;
}) {
  const { push } = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [title, setTitle] = useState(item.title);
  const [description, setDescription] = useState(item.description);
  const [eventDate, setEventDate] = useState(item.eventDate ?? "");
  const [dateLabel, setDateLabel] = useState(item.dateLabel);

  async function patch(payload: Record<string, unknown>, key: string, fallback: string) {
    setBusy(key);
    try {
      const result = await adminRequest<{ message?: string }>(
        `/api/admin/timeline/${item.id}`,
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
    setDescription(item.description);
    setEventDate(item.eventDate ?? "");
    setDateLabel(item.dateLabel);
    setEditing(true);
  }

  async function saveEdit() {
    const ok = await patch(
      { title, description, eventDate, dateLabel },
      "save",
      "Milestone updated.",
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
        `/api/admin/timeline/${item.id}`,
        "DELETE",
      );
      push(result.message ?? "Milestone deleted.");
      onChanged();
    } catch (error) {
      push(errorMessage(error), "error");
    } finally {
      setBusy(null);
      setConfirmDelete(false);
    }
  }

  return (
    <article className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {!editing ? (
            <>
              {item.displayDate ? (
                <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
                  {item.displayDate}
                </span>
              ) : null}
              <h3 className="mt-1.5 font-display text-[1.1rem] font-semibold leading-snug tracking-[-0.02em] text-ink">
                {item.title}
              </h3>
              {item.description ? (
                <p className="mt-1.5 max-w-2xl whitespace-pre-line text-[14px] leading-6 text-ink-soft">
                  {item.description}
                </p>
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
            <span className="label">Description</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={4}
              maxLength={2000}
              className="field resize-y leading-7"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label">Date</span>
              <input
                type="date"
                value={eventDate}
                onChange={(event) => setEventDate(event.target.value)}
                className="field"
              />
            </label>
            <label className="block">
              <span className="label">Date label override (optional)</span>
              <input
                value={dateLabel}
                onChange={(event) => setDateLabel(event.target.value)}
                maxLength={80}
                placeholder="Hour 12 · or leave blank to use the date"
                className="field"
              />
            </label>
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

export function TimelineManager({ items }: { items: TimelineItem[] }) {
  const router = useRouter();
  const { push } = useToast();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [dateLabel, setDateLabel] = useState("");
  const [busy, setBusy] = useState(false);

  async function create() {
    if (!title.trim()) {
      push("Give the milestone a title first.", "error");
      return;
    }
    setBusy(true);
    try {
      const result = await adminRequest<{ message?: string }>("/api/admin/timeline", "POST", {
        title,
        description,
        eventDate,
        dateLabel,
      });
      push(result.message ?? "Milestone added.");
      setTitle("");
      setDescription("");
      setEventDate("");
      setDateLabel("");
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
          Add a milestone
        </h2>
        <div className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label">Title</span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={140}
                placeholder="Hour 12 checkpoint"
                className="field"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="label">Date</span>
                <input
                  type="date"
                  value={eventDate}
                  onChange={(event) => setEventDate(event.target.value)}
                  className="field"
                />
              </label>
              <label className="block">
                <span className="label">Label</span>
                <input
                  value={dateLabel}
                  onChange={(event) => setDateLabel(event.target.value)}
                  maxLength={80}
                  placeholder="Hour 12"
                  className="field"
                />
              </label>
            </div>
          </div>
          <label className="block">
            <span className="label">Description</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={4}
              maxLength={2000}
              placeholder="What happened at this point in the challenge?"
              className="field resize-y leading-7"
            />
          </label>
        </div>
        <button type="button" onClick={create} disabled={busy} className="btn-primary btn-sm mt-5">
          {busy ? <Spinner /> : <Plus className="size-4" strokeWidth={2.4} />}
          Add milestone
        </button>
      </section>

      <div className="space-y-4">
        {items.length === 0 ? (
          <div className="card p-8 text-center">
            <p className="text-[14px] text-ink-soft">
              No milestones yet. Add the start, checkpoints and the final result.
            </p>
          </div>
        ) : (
          items.map((item, index) => (
            <TimelineCard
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
