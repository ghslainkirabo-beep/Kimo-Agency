import { clampDesc, fitTitle, languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { Link, T } from "@/i18n/client";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { SaveButton } from "@/components/SaveButton";
import { Photo } from "@/components/Photo";
import { PhotoViewer } from "@/components/PhotoViewer";
import { ViewTransition } from "react";
import { CurrencySwitch, Days, Price } from "@/components/Money";
import { TourRequest } from "@/components/TourRequest";
import { Reviews } from "@/components/Reviews";
import { Checklist } from "@/components/ui";
import { PRICES_UPDATED, tours } from "@/content/tours";
import { PrintButton } from "@/components/PrintButton";
import { isLocale } from "@/i18n/config";
import { ldJson, tourPage } from "@/lib/schema";

export function generateStaticParams() {
  return tours.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/tours/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const t = tours.find((x) => x.slug === slug);
  return t ? { title: fitTitle(t.name), description: clampDesc(t.summary), alternates: { canonical: `/tours/${t.slug}`, languages: languages(`/tours/${t.slug}`) }, openGraph: { url: `/tours/${t.slug}`, images: ["/opengraph-image"] } } : {};
}

export default async function TourPage({ params }: PageProps<"/tours/[slug]">) {
  const { slug, lang: l } = (await params) as { slug: string; lang?: string };
  const lang = l && isLocale(l) ? l : "en";
  const i = tours.findIndex((x) => x.slug === slug);
  if (i < 0) notFound();
  const t = tours[i];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(tourPage(t, lang))} />
      <div className="relative h-[46vh] min-h-80 overflow-hidden">
        <ViewTransition name={`trip-photo-${t.slug}`} share="morph" default="none">
          <div className="absolute inset-0 overflow-hidden"><Photo name={t.photo} priority sizes="100vw" className="parallax absolute inset-0 size-full" /></div>
        </ViewTransition>
        <Photo name={t.photo} credit creditOnly creditAt="right-3 top-24 sm:top-28" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--bg)] via-transparent to-transparent" />
        <PhotoViewer name={t.photo} />
      </div>
      <div className="relative mx-auto -mt-32 max-w-6xl px-5">
        <Link href="/tours" className="btn btn-ghost glass mb-5 h-10 min-h-0 px-4 text-sm"><Icon name="arrow" size={16} className="rotate-180" /> <T>{"All tours"}</T></Link>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {t.countries.map((c) => <span key={c} className={`fi fi-${c} !h-5 !w-7 rounded`} />)}
              <span className="chip"><Days n={t.days} /></span>
              {t.style.map((s) => <span key={s} className="chip"><T>{s}</T></span>)}
            </div>
            <ViewTransition name={`trip-title-${t.slug}`} share="morph-text" default="none"><h1 className="mt-4 w-fit text-balance text-4xl font-semibold tracking-[-0.035em] sm:text-6xl"><T>{t.name}</T></h1></ViewTransition>
            <p className="mt-4 max-w-2xl text-lg text-ink-2"><T>{t.summary}</T></p>
          </div>
          <SaveButton item={{ kind: "tour", id: t.slug }} label={t.name} className="shrink-0" />
        </div>

        <div className="fold-split mt-12 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-12">
            <section className="haze">
              <h2 className="text-2xl font-semibold tracking-tight"><T>{"Highlights"}</T></h2>
              <div className="mt-5"><Checklist items={t.highlights} /></div>
            </section>
            <section>
              <h2 className="text-2xl font-semibold tracking-tight"><T>{"Day by day"}</T></h2>
              <ol className="relative mt-6 space-y-6 border-l-2 border-line pl-7">
                {t.itinerary.map((d) => (
                  <li key={d.day} className="reveal relative">
                    <span className="absolute -left-[37px] top-0.5 grid size-5 place-items-center rounded-full border-4 border-bg bg-[var(--teal)]" />
                    <p className="text-sm font-semibold text-teal-ink"><T>{d.day}</T></p>
                    <h3 className="mt-0.5 text-lg font-semibold"><T>{d.title}</T></h3>
                    <p className="mt-1.5 leading-relaxed text-ink-2"><T>{d.text}</T></p>
                  </li>
                ))}
              </ol>
            </section>
            <section className="grid gap-5 sm:grid-cols-2">
              <div className="card p-6"><p className="font-semibold"><T>{"Included"}</T></p><div className="mt-4"><Checklist items={t.includes} /></div></div>
              <div className="card p-6">
                <p className="font-semibold"><T>{"Not included"}</T></p>
                <ul className="mt-4 space-y-3">
                  {t.excludes.map((x) => (
                    <li key={x} className="flex gap-3 text-[15px]"><span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-bg-2 text-ink-3"><Icon name="x" size={13} strokeWidth={2.4} /></span><T>{x}</T></li>
                  ))}
                </ul>
              </div>
            </section>
            <p className="rounded-3xl bg-bg-2 p-5 text-[15px] text-ink-2"><span className="font-semibold text-ink"><T>{"Best time:"}</T> </span><T>{t.bestTime}</T></p>
            <section>
              <h2 className="text-2xl font-semibold tracking-tight"><T>{"Reviews of this trip"}</T></h2>
              <div className="mt-5"><Reviews topic={t.slug} topicName={t.name} /></div>
            </section>
          </div>

          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="card p-6">
              <p className="text-sm text-ink-3"><T>{"Estimated from, per person"}</T></p>
              <p className="text-3xl font-semibold tracking-tight"><Price usd={t.from} /></p>
              <p className="mt-1 text-sm text-ink-2"><T>{"Mid-range, two people sharing, with the official 2026 permit and park fees. Your final price comes in writing before you pay."}</T></p>
              <p className="mt-2 text-xs text-ink-3"><T>{"Prices updated:"}</T> <T>{PRICES_UPDATED}</T></p>
              <CurrencySwitch className="mt-4" />
              <div className="mt-6 print:hidden"><TourRequest tour={t.name} comfort={t.comfort} /></div>
              <div className="mt-3"><PrintButton label="Print this trip or save as PDF" /></div>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
