import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { Link, T } from "@/i18n/client";
import { DestinationGrid } from "@/components/DestinationGrid";
import { Icon } from "@/components/Icon";
import { CtaBand, PageHero, Section } from "@/components/ui";
import { destinations, destRegion, destSlug, regions } from "@/content/site";

export const metadata: Metadata = {
  alternates: { canonical: "/destinations", languages: languages("/destinations") }, openGraph: { url: "/destinations", images: ["/opengraph-image"] },
  title: "Destinations from Rwanda",
  description: "Every country we help with, region by region: live local time, money, language, the visa you need and a plan with a written price.",
};

export default function Destinations() {
  return (
    <>
      <PageHero photo="jet-sky" icon="globe" eyebrow="Destinations" title="Where do you want to go?"
        intro="Pick a country to see everything in one place: the time there now, money and language, the visa you need and what to prepare.">
        <Link href="/compass" className="btn btn-primary"><T>{"Journey Compass"}</T> <Icon name="arrow" size={18} /></Link>
        <Link href="/destinations/compare" className="btn btn-ghost"><T>{"Compare countries"}</T></Link>
      </PageHero>
      {regions.map((r) => {
        const list = destinations.filter((d) => destRegion[d.code] === r.name);
        if (!list.length) return null;
        return (
          <Section key={r.name} id={destSlug(r.name)} eyebrow={r.name} title={r.cities}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {list.map((d) => (
                <Link key={d.code} href={`/destinations/${destSlug(d.country)}`} className="card group flex items-center gap-3 p-4 transition duration-300 hover:-translate-y-1">
                  <span className={`fi fi-${d.code} !h-7 !w-10 shrink-0 rounded-md shadow-sm`} />
                  <span className="min-w-0"><span className="block font-semibold leading-tight"><T>{d.country}</T></span><span className="block text-sm text-ink-3"><T>{d.city}</T></span></span>
                </Link>
              ))}
            </div>
          </Section>
        );
      })}
      <Section id="clocks" eyebrow="Right now" title="The time there, from here.">
        <DestinationGrid />
      </Section>
      <CtaBand />
    </>
  );
}
