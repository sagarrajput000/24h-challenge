export type AccentScale = {
  accent: string;
  accentDeep: string;
  accentSoft: string;
  accentInk: string;
};

const FALLBACK: AccentScale = {
  accent: "#cbee6a",
  accentDeep: "#a5cb45",
  accentSoft: "#eef7d6",
  accentInk: "#1c2410",
};

function parseHex(hex: string): [number, number, number] | null {
  const value = hex.trim().replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(value)) return null;
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
}

function toHex(rgb: [number, number, number]) {
  return `#${rgb.map((c) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, "0")).join("")}`;
}

export function mixHex(a: string, b: string, amount: number): string {
  const rgbA = parseHex(a);
  const rgbB = parseHex(b);
  if (!rgbA || !rgbB) return a;
  return toHex([
    rgbA[0] + (rgbB[0] - rgbA[0]) * amount,
    rgbA[1] + (rgbB[1] - rgbA[1]) * amount,
    rgbA[2] + (rgbB[2] - rgbA[2]) * amount,
  ]);
}

function luminance(hex: string): number {
  const rgb = parseHex(hex);
  if (!rgb) return 0.8;
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Builds the full accent scale (base / deep / soft / ink) from one admin-chosen hex. */
export function accentScale(hex: string | null | undefined): AccentScale {
  const accent = hex && parseHex(hex) ? hex.trim() : FALLBACK.accent;
  const isLight = luminance(accent) > 0.45;
  return {
    accent,
    accentDeep: mixHex(accent, "#000000", 0.24),
    accentSoft: mixHex(accent, "#ffffff", 0.68),
    accentInk: isLight ? "#14140f" : "#ffffff",
  };
}

export const ACCENT_PRESETS = [
  { name: "Soft lime", hex: "#cbee6a" },
  { name: "Meadow", hex: "#b7e07a" },
  { name: "Butter", hex: "#f2e08a" },
  { name: "Clay", hex: "#e9b48c" },
  { name: "Mist", hex: "#b8d8e8" },
  { name: "Blush", hex: "#f0b8c0" },
];
