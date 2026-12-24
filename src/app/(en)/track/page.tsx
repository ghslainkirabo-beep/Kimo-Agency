import { Suspense } from "react";
import { T } from "@/i18n/client";
import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { TrackRequest } from "@/components/TrackRequest";
import { PageHero, Section } from "@/components/ui";

export const metadata: Metadata = {
  alternates: { canonical: "/track", languages: languages("/track") }, openGraph: { url: "/track", images: ["/opengraph-image"] },
  title: "Track your request",
  description: "Follow your KIMO request with your reference and phone number — with or without an account.",
};

export default function TrackPage() {
  return (
    <>
      <PageHero photo="visa-passport" icon="search" eyebrow="Track" title="Follow your request." intro="Type the KIMO reference we gave you and the phone number you used. You see every step and our reply, with or without an account." />
      <Section eyebrow="Your reference" title="Where is my request now?" intro="Your reference starts with KS- or KIMO-. It is on the screen after you send your plan, and in our messages to you.">
        <Suspense fallback={<div className="card p-5 text-ink-3 sm:p-8"><T>{"Loading…"}</T></div>}>
          <TrackRequest />
        </Suspense>
      </Section>
    </>
  );
}
