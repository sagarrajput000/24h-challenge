import type { Metadata } from "next";
import { AnnouncementsSection } from "@/components/public/announcements-section";
import { Hero } from "@/components/public/hero";
import { PaymentCard } from "@/components/public/payment-card";
import { ProgressCard } from "@/components/public/progress-card";
import { PurposeView } from "@/components/public/purpose-view";
import { SiteFooter } from "@/components/public/site-footer";
import { SiteHeader } from "@/components/public/site-header";
import { TimelineSection } from "@/components/public/timeline-section";
import { Paragraphs } from "@/components/ui/paragraphs";
import { Reveal } from "@/components/ui/reveal";
import type { PurposeFields } from "@/db/schema";
import { getPublicData } from "@/lib/data";
import { formatIstDateTime } from "@/lib/time";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  const { website, challenge } = await getPublicData();
  const title = `${website.heroHeading || challenge.title} · ${website.siteName}`;
  const description = website.heroDescription || challenge.description;
  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function HomePage() {
  const { challenge, payment, purpose, announcements, timeline, website, status, serverNow } =
    await getPublicData();

  const purposeFields: PurposeFields = {
    heading: purpose.heading,
    subtitle: purpose.subtitle,
    story: purpose.story,
    earningReason: purpose.earningReason,
    personalGoal: purpose.personalGoal,
    motivation: purpose.motivation,
    quote: purpose.quote,
    imageMediaId: purpose.imageMediaId,
  };

  const startAt = new Date(challenge.startAt).toISOString();
  const endAt = new Date(challenge.endAt).toISOString();

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader siteName={website.siteName} />

      <main className="flex-1">
        <Hero
          eyebrow={website.heroEyebrow}
          heading={website.heroHeading || challenge.title}
          description={website.heroDescription || challenge.description}
          status={status}
          startAt={startAt}
          endAt={endAt}
          countdownEnabled={challenge.countdownEnabled}
          serverNow={serverNow}
          showStoryCta={purpose.visible}
          showPaymentCta={payment.enabled}
        />

        <section id="progress" className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
          <Reveal>
            <ProgressCard
              current={challenge.currentAmount}
              target={challenge.targetAmount}
              updatedAtLabel={formatIstDateTime(challenge.updatedAt)}
            />
          </Reveal>
        </section>

        <section id="support" className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
          {payment.enabled ? (
            <Reveal>
              <PaymentCard
                upiId={payment.upiId}
                instructions={payment.instructions}
                qrUrl={payment.qrMediaId ? `/api/media/${payment.qrMediaId}` : null}
                siteName={website.siteName}
              />
            </Reveal>
          ) : (
            <Reveal>
              <div className="card p-8 text-center">
                <span className="eyebrow justify-center">Support</span>
                <h2 className="mt-3 font-display text-2xl font-semibold tracking-[-0.02em] text-ink sm:text-3xl">
                  Payment details aren&apos;t published right now
                </h2>
                <p className="mx-auto mt-3 max-w-xl text-[15px] leading-7 text-ink-soft">
                  The support section has been switched off for the moment. Check back later, or
                  follow the updates below.
                </p>
              </div>
            </Reveal>
          )}
        </section>

        {purpose.visible ? (
          <section id="story" className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
            <Reveal>
              <PurposeView
                fields={purposeFields}
                imageUrl={purpose.imageMediaId ? `/api/media/${purpose.imageMediaId}` : null}
              />
            </Reveal>
          </section>
        ) : null}

        <section id="updates" className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
          <Reveal>
            <AnnouncementsSection items={announcements} />
          </Reveal>
        </section>

        <section id="timeline" className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
          <Reveal>
            <TimelineSection items={timeline} />
          </Reveal>
        </section>

        {website.aboutBody || website.aboutTitle ? (
          <section id="about" className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-16">
            <Reveal>
              <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
                <div>
                  <span className="eyebrow">About</span>
                  <h2 className="mt-3 font-display text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[2.5rem] sm:leading-[1.05]">
                    {website.aboutTitle || "About this challenge"}
                  </h2>
                </div>
                <div className="card p-6 sm:p-8">
                  <Paragraphs text={website.aboutBody} />
                </div>
              </div>
            </Reveal>
          </section>
        ) : null}
      </main>

      <SiteFooter site={website} />
    </div>
  );
}
