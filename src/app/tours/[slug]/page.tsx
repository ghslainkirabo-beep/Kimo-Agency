import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { SaveButton } from "@/components/SaveButton";
import { TourArt } from "@/components/TourArt";
import { TourRequest } from "@/components/TourRequest";
import { Reviews } from "@/components/Reviews";
import { Checklist } from "@/components/ui";
import { tours } from "@/content/tours";

export function generateStaticParams() {
  return tours.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/tours/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const t = tours.find((x) => x.slug === slug);
  return t ? { title: t.name, description: t.summary, alternates: { canonical: `/tours/${t.slug}` } } : {};
}

export default async function TourPage({ params }: PageProps<"/tours/[slug]">) {
  const { slug } = await params;
  const i = tours.findIndex((x) => x.slug === slug);
  if (i < 0) notFound();
  const t = tours[i];
  return (
    <>
      <div className="relative h-[46vh] min-h-80 overflow-hidden">
        <TourArt colors={t.art} seed={i} className="absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg)] via-transparent to-transparent" />
      </div>
      <div className="relative mx-auto -mt-32 max-w-6xl px-5">
        <Link href="/tours" className="btn btn-ghost glass mb-5 h-10 min-h-0 px-4 text-sm"><Icon name="arrow" size={16} className="rotate-180" /> All tours</Link>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {t.countries.map((c) => <span key={c} className={`fi fi-${c} !h-5 !w-7 rounded`} />)}
              <span className="chip">{t.days} day{t.days > 1 ? "s" : ""}</span>
              {t.style.map((s) => <span key={s} className="chip">{s}</span>)}
            </div>
            <h1 className="mt-4 text-balance text-4xl font-semibold tracking-[-0.035em] sm:text-6xl">{t.name}</h1>
            <p className="mt-4 max-w-2xl text-lg text-ink-2">{t.summary}</p>
          </div>
          <SaveButton item={{ kind: "tour", id: t.slug }} label={t.name} className="shrink-0" />
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-12">
            <section>
              <h2 className="text-2xl font-semibold tracking-tight">Highlights</h2>
              <div className="mt-5"><Checklist items={t.highlights} /></div>
            </section>
            <section>
              <h2 className="text-2xl font-semibold tracking-tight">Day by day</h2>
              <ol className="relative mt-6 space-y-6 border-l-2 border-line pl-7">
                {t.itinerary.map((d) => (
                  <li key={d.day} className="reveal relative">
                    <span className="absolute -left-[37px] top-0.5 grid size-5 place-items-center rounded-full border-4 border-bg bg-[var(--teal)]" />
                    <p className="text-sm font-semibold text-teal-ink">{d.day}</p>
                    <h3 className="mt-0.5 text-lg font-semibold">{d.title}</h3>
                    <p className="mt-1.5 leading-relaxed text-ink-2">{d.text}</p>
                  </li>
                ))}
              </ol>
            </section>
            <section className="grid gap-5 sm:grid-cols-2">
              <div className="card p-6"><p className="font-semibold">Included</p><div className="mt-4"><Checklist items={t.includes} /></div></div>
              <div className="card p-6">
                <p className="font-semibold">Not included</p>
                <ul className="mt-4 space-y-3">
                  {t.excludes.map((x) => (
                    <li key={x} className="flex gap-3 text-[15px]"><span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-bg-2 text-ink-3"><Icon name="x" size={13} strokeWidth={2.4} /></span>{x}</li>
                  ))}
                </ul>
              </div>
            </section>
            <p className="rounded-3xl bg-bg-2 p-5 text-[15px] text-ink-2"><span className="font-semibold text-ink">Best time: </span>{t.bestTime}</p>
            <section>
              <h2 className="text-2xl font-semibold tracking-tight">Reviews of this trip</h2>
              <div className="mt-5"><Reviews topic={t.slug} topicName={t.name} /></div>
            </section>
          </div>

          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="card p-6">
              <p className="text-sm text-ink-3">Price per person</p>
              <p className="text-2xl font-semibold tracking-tight">Written quote</p>
              <p className="mt-1 text-sm text-ink-2">Depends on comfort level, group size and season. Park permits are set by the authorities.</p>
              <div className="mt-6"><TourRequest tour={t.name} comfort={t.comfort} /></div>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
