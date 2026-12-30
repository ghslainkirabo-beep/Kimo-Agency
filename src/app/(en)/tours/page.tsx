import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { TourCatalog } from "@/components/TourCatalog";
import { HeroFrame } from "@/components/HeroFrame";
import { CtaBand, Section } from "@/components/ui";

export const metadata: Metadata = {
  alternates: { canonical: "/tours", languages: languages("/tours") }, openGraph: { url: "/tours", images: ["/opengraph-image"] }, title: "Tours & safaris", description: "Gorilla trekking, Akagera Big Five, Nyungwe chimps, Lake Kivu and multi-country safaris — day-by-day plans with a written quote." };

export default function Tours() {
  return (
    <>
      <HeroFrame set="tours" />
      <Section eyebrow="All trips" title="Find your trip.">
        <TourCatalog />
      </Section>
      <CtaBand photo="mara-balloon" title="Want something different?" text="Mix trips, add days or plan for a group — tell us who is coming and when." />
    </>
  );
}
