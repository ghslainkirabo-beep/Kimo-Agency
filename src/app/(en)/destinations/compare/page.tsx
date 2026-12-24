import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CountryCompare } from "@/components/CountryCompare";
import { PageHero, Section } from "@/components/ui";

export const metadata: Metadata = {
  alternates: { canonical: "/destinations/compare", languages: languages("/destinations/compare") }, openGraph: { url: "/destinations/compare", images: ["/opengraph-image"] },
  title: "Compare countries side by side",
  description: "Two or three countries in columns: time, money, language, what we help with, visa types and the official page.",
};

export default function ComparePage() {
  return (
    <>
      <PageHero photo="passport-africa" icon="globe" eyebrow="Compare" title="Countries, side by side."
        intro="Pick two or three. See the time there, money, language, what we help with and the visa types, with the official page for each." />
      <Section id="compare" eyebrow="Compare" title="Your shortlist.">
        <Suspense fallback={<div className="skeleton h-96 rounded-[var(--radius)]" />}><CountryCompare /></Suspense>
      </Section>
    </>
  );
}
