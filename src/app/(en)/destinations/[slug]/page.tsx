import { clampDesc, fitTitle, languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link, T } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { LiveClock } from "@/components/LiveClock";
import { SaveButton } from "@/components/SaveButton";
import { Checklist, CtaBand, Feature, PageHero, Section } from "@/components/ui";
import { company, destinations, destPhoto, destRegion, destSlug, purposes, type Purpose } from "@/content/site";
import { docsFor, VISA_UPDATED, visaInfo, type VisaPurpose } from "@/content/visas";
import { books } from "@/i18n/books";
import { isLocale, translate } from "@/i18n/config";

export function generateStaticParams() {
  return destinations.map((d) => ({ slug: destSlug(d.country) }));
}

const find = (slug: string) => destinations.find((d) => destSlug(d.country) === slug);

export async function generateMetadata({ params }: PageProps<"/destinations/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const d = find(slug);
  if (!d) return {};
  const path = `/destinations/${slug}`;
  return {
    title: fitTitle(`${d.country} from Rwanda — study, work and visit`),
    description: clampDesc(`Going to ${d.country} from Rwanda: local time, money and language, the visa you need with the official link, documents and a plan with a written price.`),
    alternates: { canonical: path, languages: languages(path) },
    openGraph: { url: path, images: ["/opengraph-image"] },
  };
}

const icon: Record<Purpose, string> = { study: "study", work: "work", visit: "visa", travel: "plane", live: "home" };
const text: Record<Purpose, string> = {
  study: "Course and school choice, admission, scholarships search and the student visa file.",
  work: "Work permits and offers checked with the employer — never pay to reserve a job.",
  visit: "Tourism, business and family visits: documents, forms and appointments.",
  travel: "Flights and stays, compared and booked with the full price shown first.",
  live: "Moving for good: residency path, housing, school for children and settling in.",
};

export default async function Destination({ params }: PageProps<"/destinations/[slug]">) {
  const { slug, lang: l } = (await params) as { slug: string; lang?: string };
  const d = find(slug);
  if (!d) notFound();
  // Sentences with the country's name, translated here (the phrasebooks hold them with {country}/{city}).
  const book = books[l && isLocale(l) ? l : "en"];
  const vars = { country: translate(book, d.country), city: translate(book, d.city) };
  const t = (s: string, extra?: Record<string, string>) => translate(book, s, { ...vars, ...extra });
  const v = visaInfo.find((x) => x.code === d.code);
  const visaPurposes = (["visit", "study", "work"] as VisaPurpose[]).filter((p) => d.for.includes(p as Purpose));
  const label = (p: Purpose) => purposes.find((x) => x.id === p)?.label ?? p;
  const wa = company.whatsapp ? `https://wa.me/${company.whatsapp}?text=${encodeURIComponent(`Hello KIMO, about: ${d.country} (${d.city}) — I would like help with my plan.`)}` : null;

  return (
    <>
      <PageHero photo={destPhoto[d.code] ?? "plane-wing"} icon="globe" eyebrow={destRegion[d.code] ?? "Destinations"} title={t("{country}, from Kigali.")}
        intro={t("Everything about going to {country} in one place: the time there now, money and language, the visa you need and what to prepare. An advisor confirms every detail in writing.")}>
        <Link href={`/plan?to=${d.code}`} className="btn btn-primary"><T>{"Start my plan"}</T> <Icon name="arrow" size={18} /></Link>
        {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-ghost"><T>{"Ask about this country on WhatsApp"}</T></a>}
      </PageHero>

      <Section eyebrow="At a glance" title={t("{city}, right now.")}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card p-5"><span className={`fi fi-${d.code} !h-7 !w-10 rounded-md shadow-sm`} /><p className="mt-3 text-xs font-semibold uppercase tracking-[.14em] text-ink-3"><T>{"Local time"}</T></p><LiveClock tz={d.tz} /></div>
          <div className="card p-5"><Icon name="globe" size={22} className="text-teal-ink" /><p className="mt-3 text-xs font-semibold uppercase tracking-[.14em] text-ink-3"><T>{"Money"}</T></p><p className="text-2xl font-semibold tracking-tight">{d.currency}</p></div>
          <div className="card p-5"><Icon name="chat" size={22} className="text-teal-ink" /><p className="mt-3 text-xs font-semibold uppercase tracking-[.14em] text-ink-3"><T>{"Language"}</T></p><p className="text-xl font-semibold tracking-tight"><T>{d.language}</T></p></div>
          <div className="card p-5"><Icon name="plane" size={22} className="text-teal-ink" /><p className="mt-3 text-xs font-semibold uppercase tracking-[.14em] text-ink-3"><T>{"Main airport"}</T></p><p className="text-2xl font-semibold tracking-tight">{d.iata}</p><p className="text-sm text-ink-3"><T>{d.city}</T></p></div>
        </div>
        <div className="mt-4 flex items-center justify-end gap-3">
          <Link href={`/destinations/compare?c=${d.code}${d.code === "gb" ? ",ca" : ",gb"}`} className="btn btn-ghost h-11 min-h-0 px-4 text-sm"><T>{"Compare with another country"}</T></Link>
          <SaveButton item={{ kind: "place", id: d.code }} label={d.country} />
        </div>
      </Section>

      <Section eyebrow="What you can do there" title={t("Your options in {country}.")} intro="Pick the one that fits. Each starts your plan with the country already chosen.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {d.for.map((p) => (
            <Feature key={p} icon={icon[p]} photo={p === "live" ? "apartment" : undefined} badge={d.country} title={label(p)} text={text[p]} href={`/plan?to=${d.code}&for=${p}`} />
          ))}
        </div>
      </Section>

      {v && (
        <Section id="visa" eyebrow="Visa" title="The visa you would need." intro="Whether you need a visa depends on your passport. These are the usual types; the official page and your advisor have the final word.">
          <div className="card divide-y divide-line overflow-hidden">
            {visaPurposes.map((p) => (
              <div key={p} className="grid gap-1 p-5 sm:grid-cols-[180px_1fr] sm:gap-6">
                <p className="font-semibold">{label(p as Purpose)}</p>
                <p className="text-ink-2"><T>{v[p]}</T></p>
              </div>
            ))}
            {v.zone && <p className="p-5 text-sm text-ink-2">{t("{country} is in the {zone}.", { zone: translate(book, v.zone) })}</p>}
            {v.note && <p className="p-5 text-sm text-ink-2"><T>{v.note}</T></p>}
            <div className="flex flex-wrap items-center justify-between gap-3 p-5">
              <a href={v.official.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-semibold text-[var(--link)] hover:underline"><Icon name="shield" size={16} /> {v.official.label}</a>
              <span className="text-xs text-ink-3"><T>{"Checked"}</T> {VISA_UPDATED}</span>
            </div>
          </div>
        </Section>
      )}

      <Section id="documents" eyebrow="Prepare" title="What you usually need." intro="A starting list. Your advisor gives you the exact checklist for your case.">
        <div className="grid gap-6 lg:grid-cols-3">
          {visaPurposes.map((p) => (
            <div key={p} className="card p-6">
              <p className="mb-4 font-semibold">{label(p as Purpose)}</p>
              <Checklist items={docsFor[p]} />
            </div>
          ))}
        </div>
      </Section>

      <Section id="costs" eyebrow="Costs" title="What it costs." intro="We don't publish guesses. You get a written price before we start: our fee, official fees and other costs, each shown separately.">
        <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
          <p className="max-w-xl text-ink-2">{t("Ask for a written price for {country}: it lists the embassy or permit fees, our fee and any other cost, with nothing hidden.")}</p>
          <Link href={`/plan?to=${d.code}`} className="btn btn-primary"><T>{"Get my written price"}</T> <Icon name="arrow" size={18} /></Link>
        </div>
      </Section>

      <Section className="haze" eyebrow="More places" title="Other destinations.">
        <div className="flex flex-wrap gap-2">
          {destinations.filter((x) => x.code !== d.code).map((x) => (
            <Link key={x.code} href={`/destinations/${destSlug(x.country)}`} className="chip inline-flex items-center gap-2 !px-3 !py-2 !text-sm"><span className={`fi fi-${x.code} rounded-[2px]`} /><T>{x.country}</T></Link>
          ))}
        </div>
      </Section>

      <CtaBand title={t("Ready for {country}?")} text="Tell us why you're going and when. An advisor replies with a clear plan and a written price." />
    </>
  );
}
