import type { Metadata, Viewport } from "next";
import type { CSSProperties, ReactNode } from "react";
import localFont from "next/font/local";
import "./globals.css";
import { accentScale } from "@/lib/color";
import { getAccentHex } from "@/lib/data";

const inter = localFont({
  src: "../../public/fonts/inter.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});

const interTight = localFont({
  src: "../../public/fonts/inter-tight.woff2",
  variable: "--font-tight",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "24H CHALLENGE — ₹5,000 IN 24 HOURS",
    template: "%s · 24H CHALLENGE",
  },
  description:
    "A personal 24-hour challenge to earn ₹5,000 — tracked in public, updated by hand, with a live progress total.",
};

export const viewport: Viewport = {
  themeColor: "#f7f4ec",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const scale = accentScale(await getAccentHex());

  const accentVars = {
    "--color-accent": scale.accent,
    "--color-accent-deep": scale.accentDeep,
    "--color-accent-soft": scale.accentSoft,
    "--color-accent-ink": scale.accentInk,
  } as CSSProperties;

  return (
    <html lang="en" className={`${inter.variable} ${interTight.variable}`}>
      <body
        className="min-h-dvh bg-canvas font-sans text-ink antialiased selection:bg-accent"
        style={accentVars}
      >
        {children}
      </body>
    </html>
  );
}
