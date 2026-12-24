import { Link2, Mail, Phone } from "lucide-react";
import type { WebsiteSettings } from "@/db/schema";

const SOCIALS = [
  { key: "socialInstagram", label: "Instagram" },
  { key: "socialX", label: "X / Twitter" },
  { key: "socialYoutube", label: "YouTube" },
  { key: "socialLinkedin", label: "LinkedIn" },
] as const;

export function SiteFooter({ site }: { site: WebsiteSettings }) {
  const socials = SOCIALS.map((item) => ({ label: item.label, url: site[item.key] })).filter(
    (item) => item.url.trim().length > 0,
  );
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-white/70">
      <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-xl bg-ink text-[11px] font-bold tracking-tight text-accent">
                24H
              </span>
              <span className="font-display text-[15px] font-semibold tracking-[-0.01em] text-ink">
                {site.siteName}
              </span>
            </div>
            {site.footerNote ? (
              <p className="mt-4 max-w-sm text-[14px] leading-6 text-ink-soft">{site.footerNote}</p>
            ) : null}
            <p className="mt-4 max-w-sm text-[13px] leading-6 text-ink-faint">
              Payments shown on this site are voluntary and are never verified automatically.
            </p>
          </div>

          <div>
            <h3 className="eyebrow">Contact</h3>
            <ul className="mt-4 space-y-3 text-[14px] text-ink-soft">
              {site.contactEmail ? (
                <li>
                  <a
                    href={`mailto:${site.contactEmail}`}
                    className="inline-flex items-center gap-2 transition hover:text-ink"
                  >
                    <Mail className="size-4" strokeWidth={2} />
                    {site.contactEmail}
                  </a>
                </li>
              ) : null}
              {site.contactPhone ? (
                <li>
                  <a
                    href={`tel:${site.contactPhone.replace(/\s+/g, "")}`}
                    className="inline-flex items-center gap-2 transition hover:text-ink"
                  >
                    <Phone className="size-4" strokeWidth={2} />
                    {site.contactPhone}
                  </a>
                </li>
              ) : null}
              {!site.contactEmail && !site.contactPhone ? (
                <li className="text-ink-faint">Contact details will be added soon.</li>
              ) : null}
            </ul>
          </div>

          <div>
            <h3 className="eyebrow">Elsewhere</h3>
            <ul className="mt-4 space-y-3 text-[14px] text-ink-soft">
              {socials.length === 0 ? (
                <li className="text-ink-faint">No social links added yet.</li>
              ) : (
                socials.map((social) => (
                  <li key={social.label}>
                    <a
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="inline-flex items-center gap-2 transition hover:text-ink"
                    >
                      <Link2 className="size-4" strokeWidth={2} />
                      {social.label}
                    </a>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-line pt-6 text-[13px] text-ink-faint sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {site.siteName}. All rights reserved.
          </p>
          <p className="text-[13px] text-ink-faint">
            Payments shown on this site are voluntary and are never verified automatically.
          </p>
        </div>
      </div>
    </footer>
  );
}
