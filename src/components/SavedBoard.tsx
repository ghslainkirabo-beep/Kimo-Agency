"use client";
import { Days, Price } from "./Money";
import { Link, T } from "@/i18n/client";
import { destinations } from "@/content/site";
import { tours } from "@/content/tours";
import { useSaved } from "@/lib/saved";
import { Icon } from "./Icon";
import { SaveButton } from "./SaveButton";
import { Photo } from "./Photo";

export function SavedBoard() {
  const { items } = useSaved();
  const savedTours = tours.map((t, i) => ({ t, i })).filter(({ t }) => items.some((x) => x.kind === "tour" && x.id === t.slug));
  const savedPlaces = destinations.filter((d) => items.some((x) => x.kind === "place" && x.id === d.code));

  if (!savedTours.length && !savedPlaces.length)
    return (
      <div className="card grid place-items-center px-6 py-20 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-bg-2 text-ink-3"><Icon name="heart" size={28} /></span>
        <h2 className="mt-5 text-2xl font-semibold tracking-tight"><T>{"Nothing saved yet."}</T></h2>
        <p className="mt-2 max-w-sm text-ink-2"><T>{"Tap the heart on any tour or destination to keep it here. Your board stays on this device."}</T></p>
        <div className="mt-6 flex flex-wrap justify-center gap-3"><Link href="/tours" className="btn btn-primary"><T>{"Browse tours"}</T></Link><Link href="/#destinations" className="btn btn-ghost"><T>{"Destinations"}</T></Link></div>
      </div>
    );

  const plan = `/plan?for=travel`;
  return (
    <div className="space-y-12">
      {savedPlaces.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold">Places · {savedPlaces.length}</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {savedPlaces.map((d) => (
              <Link key={d.code} href={`/plan?to=${d.code}`} className="card relative p-5 transition hover:-translate-y-1">
                <div className="absolute right-3 top-3"><SaveButton item={{ kind: "place", id: d.code }} label={d.country} /></div>
                <span className={`fi fi-${d.code} !h-7 !w-10 rounded-md`} />
                <p className="mt-4 font-semibold"><T>{d.country}</T></p><p className="text-sm text-ink-3"><T>{d.city}</T></p>
              </Link>
            ))}
          </div>
        </section>
      )}
      {savedTours.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold"><T>{"Trips"}</T> · {savedTours.length}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {savedTours.map(({ t }) => (
              <Link key={t.slug} href={`/tours/${t.slug}`} className="card relative overflow-hidden transition hover:-translate-y-1">
                <div className="absolute right-3 top-3 z-10"><SaveButton item={{ kind: "tour", id: t.slug }} label={t.name} /></div>
                <Photo name={t.photo} sizes="(min-width: 640px) 33vw, 100vw" className="h-32 w-full" />
                <div className="p-5"><p className="font-semibold"><T>{t.name}</T></p><p className="text-sm text-ink-3"><Days n={t.days} /> · <T>{"Est. from"}</T> <Price usd={t.from} /></p></div>
              </Link>
            ))}
          </div>
          {savedTours.length >= 2 && <Link href={`/tours/compare?ids=${savedTours.slice(0, 3).map(({ t }) => t.slug).join(",")}`} className="btn btn-ghost mt-5"><T>{"Compare saved trips"}</T></Link>}
        </section>
      )}
      <Link href={plan} className="btn btn-gold"><T>{"Plan a trip from my board"}</T> <Icon name="arrow" size={18} /></Link>
    </div>
  );
}
