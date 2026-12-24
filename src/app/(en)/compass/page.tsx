import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { Compass } from "@/components/Compass";
import { PageHero, Section } from "@/components/ui";

export const metadata: Metadata = {
  alternates: { canonical: "/compass", languages: languages("/compass") }, openGraph: { url: "/compass", images: ["/opengraph-image"] },
  title: "Journey Compass — find your way abroad",
  description: "Three taps: what you want to do, where and when. See the countries where we help, the usual steps and start a plan already filled in.",
};

export default function CompassPage() {
  return (
    <>
      <PageHero photo="traveler" icon="globe" eyebrow="Journey Compass" title="Three taps to your way."
        intro="Tell us what you want to do, where and when. You get the countries where we help, the usual steps and a plan already filled in." />
      <Section id="compass" eyebrow="Your compass" title="Let's find your way.">
        <Compass />
      </Section>
    </>
  );
}
