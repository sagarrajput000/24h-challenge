"use client";

let csrfToken = "";

export function setCsrfToken(token: string | null | undefined) {
  csrfToken = token ?? "";
}

async function ensureToken(): Promise<string> {
  if (csrfToken) return csrfToken;
  const res = await fetch("/api/admin/csrf", { credentials: "same-origin", cache: "no-store" });
  const data = (await res.json().catch(() => null)) as { token?: string } | null;
  if (res.ok && data?.token) {
    csrfToken = data.token;
    return csrfToken;
  }
  throw new Error("Your session expired. Please sign in again.");
}

async function parseResponse<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => null)) as
    | ({ ok?: boolean; error?: string } & Record<string, unknown>)
    | null;

  if (!res.ok || !data?.ok) {
    if (res.status === 401) {
      csrfToken = "";
      // Deliberate hard navigation: this module is plain code outside React, so
      // there is no router instance, and a full reload also resets the cached
      // CSRF token and any stale in-memory dashboard state.
      if (typeof window !== "undefined") {
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = "/admin/login";
      }
    }
    const message =
      (data && typeof data.error === "string" && data.error) || `Request failed (${res.status}).`;
    throw new Error(message);
  }

  return data as unknown as T;
}

export async function adminRequest<T = { message?: string }>(
  url: string,
  method: "POST" | "PATCH" | "DELETE",
  body?: unknown,
): Promise<T> {
  const token = await ensureToken();
  const res = await fetch(url, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json", "x-csrf-token": token },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return parseResponse<T>(res);
}

export async function adminUpload<T = { message?: string }>(
  url: string,
  formData: FormData,
): Promise<T> {
  const token = await ensureToken();
  const res = await fetch(url, {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: { "x-csrf-token": token },
    body: formData,
  });
  return parseResponse<T>(res);
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong. Please try again.";
}
