import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { ScamCheck } from "@/components/ScamCheck";
import { Checklist, PageHero, Section } from "@/components/ui";
import { StrikeSwap } from "@/components/TextFx";

export const metadata: Metadata = {
  alternates: { canonical: "/safety", languages: languages("/safety") }, openGraph: { url: "/safety", images: ["/opengraph-image"] }, title: "Real offer or scam?", description: "Check any job, school or visa offer in one minute. Free, private, no sign-up." };

export default function Safety() {
  return (
    <>
      <PageHero photo="rwanda-hills" icon="shield" eyebrow="Scam shield" title="Check an offer before you pay a franc."
        intro="Answer eight questions about the offer you received. Your answers stay on your phone — nothing is sent." />
      <section className="mx-auto max-w-4xl px-5 pt-6"><div className="card min-h-[7.5rem] p-6 sm:p-8"><StrikeSwap /></div></section>
      <section className="mx-auto max-w-4xl px-5 pt-10"><ScamCheck /></section>

      <Section eyebrow="Good signs" title="What a real offer looks like.">
        <div className="card p-6 sm:p-8">
          <Checklist items={["A company or school you can find on its own official website", "A written contract or admission letter before any payment", "Fees explained in writing, paid to a company account with a receipt", "A work visa for work, a student visa for study", "Time to read, ask questions and talk to your family"]} />
        </div>
      </Section>

      <Section eyebrow="Seen a fake?" title="Warn others." intro="Tell us who contacted you and what they asked for. We check it and warn people who ask us. If money was taken or someone is in danger, also go to the nearest police station (RIB).">
        <div className="max-w-3xl"><ContactForm kind="safety-report" cta="Report this offer" /></div>
      </Section>
    </>
  );
}
