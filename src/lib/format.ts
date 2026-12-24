export function formatMoney(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(safe);
}

export function formatRupees(value: number): string {
  return `₹${formatMoney(value)}`;
}

export function moneyToInput(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  return String(safe);
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function percentOf(current: number, target: number): number {
  if (!target || target <= 0) return 0;
  return clamp((current / target) * 100, 0, 100);
}

export function remainingOf(current: number, target: number): number {
  return Math.max(target - current, 0);
}

/** Parse a user-entered integer amount. Returns null when invalid. */
export function parseAmount(input: unknown): number | null {
  if (typeof input === "number") {
    return Number.isFinite(input) ? Math.round(input) : null;
  }
  if (typeof input !== "string") return null;
  const cleaned = input.replace(/[₹,\s]/g, "");
  if (!cleaned || !/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value)) return null;
  return Math.round(value);
}

export function truncate(text: string, max = 140): string {
  const clean = text.trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function normalizeUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}
