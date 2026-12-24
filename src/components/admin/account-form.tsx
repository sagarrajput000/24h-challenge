"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import { adminRequest, errorMessage } from "@/components/admin/api-client";
import { useToast } from "@/components/admin/toast-provider";
import { Spinner } from "@/components/admin/ui";

export function AccountForm({ email }: { email: string }) {
  const { push } = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPassword.length < 10) {
      push("Use at least 10 characters for the new password.", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      push("The new passwords do not match.", "error");
      return;
    }

    setBusy(true);
    try {
      const result = await adminRequest<{ message?: string }>("/api/admin/account", "POST", {
        currentPassword,
        newPassword,
      });
      push(result.message ?? "Password updated.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      push(errorMessage(error), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card p-5 sm:p-6">
      <h2 className="flex items-center gap-2 font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-ink">
        <KeyRound className="size-4" strokeWidth={2.2} />
        Admin account
      </h2>
      <p className="mt-1.5 text-[13px] leading-6 text-ink-soft">
        Signed in as <span className="font-medium text-ink">{email}</span>. Changing the password signs
        out every other device. There is no public registration — this is the only account.
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="label">Current password</span>
          <input
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            className="field"
            required
          />
        </label>
        <label className="block">
          <span className="label">New password</span>
          <input
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            className="field"
            minLength={10}
            required
          />
        </label>
        <label className="block">
          <span className="label">Confirm new password</span>
          <input
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className="field"
            minLength={10}
            required
          />
        </label>
      </div>

      <button type="submit" disabled={busy} className="btn-primary btn-sm mt-5">
        {busy ? <Spinner /> : <KeyRound className="size-3.5" strokeWidth={2.2} />}
        Update password
      </button>
    </form>
  );
}
