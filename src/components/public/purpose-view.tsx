"use client";

import { Compass, Flame, Quote, Sparkles, Target } from "lucide-react";
import type { PurposeFields } from "@/db/schema";

export type PurposeViewProps = {
  fields: PurposeFields;
  imageUrl: string | null;
};

const BLOCKS = [
  { key: "earningReason" as const, label: "Why I want to earn this", icon: Target },
  { key: "personalGoal" as const, label: "What I want to achieve", icon: Compass },
  { key: "motivation" as const, label: "What keeps me going", icon: Flame },
];

function Paragraphs({ text }: { text: string }) {
  const chunks = text
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  if (chunks.length === 0) return null;

  return (
    <div className="space-y-4">
      {chunks.map((chunk, index) => (
        <p key={index} className="text-[15px] leading-7 text-ink-soft whitespace-pre-line sm:text-[16px]">
          {chunk}
        </p>
      ))}
    </div>
  );
}

/** Published + preview rendering of the "Why am I earning this?" section. */
export function PurposeView({ fields, imageUrl }: PurposeViewProps) {
  const blocks = BLOCKS.filter((block) => fields[block.key].trim().length > 0);
  const hasStory = fields.story.trim().length > 0;
  const hasQuote = fields.quote.trim().length > 0;
  const hasAnyContent = hasStory || blocks.length > 0 || hasQuote || Boolean(imageUrl);

  return (
    <div>
      <span className="eyebrow">
        <Sparkles className="size-3.5" strokeWidth={2.2} />
        In my own words
      </span>
      <h2 className="mt-3 max-w-3xl font-display text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[2.5rem] sm:leading-[1.05]">
        {fields.heading || "Why am I earning this?"}
      </h2>
      {fields.subtitle ? (
        <p className="mt-4 max-w-2xl text-[16px] leading-7 text-ink-soft">{fields.subtitle}</p>
      ) : null}

      {!hasAnyContent ? (
        <div className="mt-8 rounded-2xl border border-dashed border-line-strong bg-white/60 p-6">
          <p className="text-[15px] leading-7 text-ink-soft">
            The full story behind this challenge hasn&apos;t been published yet. It will appear here,
            written by me — no one else writes this section.
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
            {hasStory ? (
              <div>
                <span className="label">My story</span>
                <Paragraphs text={fields.story} />
              </div>
            ) : null}

            {imageUrl ? (
              <figure className="overflow-hidden rounded-3xl border border-line bg-canvas/60">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt="Supporting image for why I am doing this challenge"
                  className="h-full max-h-[420px] w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              </figure>
            ) : null}
          </div>

          {blocks.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-3">
              {blocks.map((block) => {
                const Icon = block.icon;
                return (
                  <div key={block.key} className="card-flat p-5">
                    <span className="eyebrow">
                      <Icon className="size-3.5" strokeWidth={2.2} />
                      {block.label}
                    </span>
                    <div className="mt-3 space-y-3">
                      <Paragraphs text={fields[block.key]} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}

          {hasQuote ? (
            <figure className="relative overflow-hidden rounded-3xl border border-accent-deep/30 bg-accent-soft/70 p-6 sm:p-8">
              <Quote className="size-8 text-accent-ink/25" strokeWidth={2} />
              <blockquote className="mt-3 max-w-3xl font-display text-xl font-medium leading-snug tracking-[-0.02em] text-ink sm:text-2xl">
                {fields.quote}
              </blockquote>
              <figcaption className="mt-4 text-[12px] font-semibold uppercase tracking-[0.16em] text-ink-faint">
                — My reason in one line
              </figcaption>
            </figure>
          ) : null}
        </div>
      )}
    </div>
  );
}
