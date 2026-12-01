import { languages } from "@/i18n/meta";
import type { Locale } from "@/i18n/config";
import { faqPage, ldJson } from "@/lib/schema";
import type { Metadata } from "next";
import { Link, T } from "@/i18n/client";
import { BoardingPass } from "@/components/BoardingPass";
import { DestinationGrid } from "@/components/DestinationGrid";
import { JourneyLine } from "@/components/JourneyLine";
import { Icon } from "@/components/Icon";
import { CtaBand, Faq, Feature, Section } from "@/components/ui";
import { FeaturedSlider } from "@/components/FeaturedSlider";
import { Reviews } from "@/components/Reviews";
import { TrustStrip } from "@/components/TrustStrip";
import { regions, rwandaTrips } from "@/content/site";
import { PhotoSlides } from "@/components/PhotoSlides";
import { HeroPlaylist } from "@/components/HeroPlaylist";
import { Team } from "@/components/Team";

const heroCards = [
  { href: "/study", icon: "study", title: "Study abroad", text: "Course and school choice, applications, scholarships search, the visa file and your pre-departure checklist." },
  { href: "/work", icon: "work", title: "Work abroad", text: "Work permits and checked job offers — never pay to reserve a job." },
  { href: "/visas", icon: "visa", title: "Visit visas", text: "Tourism, business and family visits — documents, forms and appointments." },
];

const promises = [
  { icon: "doc", text: "A written price before you pay" },
  { icon: "shield", text: "Every job & school offer checked" },
  { icon: "clock", text: "Each step tracked, nothing hidden" },
];


export const metadata: Metadata = { alternates: { canonical: "/", languages: languages("/") } };

export function HomeView({ lang }: { lang: Locale }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(faqPage(lang))} />
      {/* Hero: a clay 3D world, the headline, and three glass cards rising over it */}
      <section className="sky relative overflow-hidden pb-10 pt-24 sm:pt-28">
        <div className="mx-auto max-w-6xl px-3 sm:px-5">
          <div className="relative">
            <HeroPlaylist className="h-[46svh] min-h-[320px] w-full sm:h-[60vh] sm:min-h-[480px] lg:max-h-[660px]" />
            <div aria-hidden className="clay-fade pointer-events-none absolute inset-y-0 left-0 hidden w-[52%] rounded-l-[40px] lg:block" />
            <div className="relative z-10 mx-auto mt-7 max-w-3xl px-2 text-center lg:pointer-events-none lg:absolute lg:left-12 lg:top-12 lg:mt-0 lg:max-w-[31rem] lg:px-0 lg:text-left">
              <p className="eyebrow" style={{ animation: "pop .5s both" }}><T>{"Kigali · to anywhere"}</T></p>
              <h1 className="mt-4 text-balance text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.045em] sm:text-7xl lg:text-[4.1rem]"> <T>{"Your world,"}</T> <span className="relative inline-block"><span className="bg-gradient-to-r from-[var(--teal-ink)] to-[var(--gold)] bg-clip-text text-transparent"><T>{"planned in Kigali."}</T></span><svg aria-hidden className="squiggle" viewBox="0 0 300 16" preserveAspectRatio="none"><path d="M3 11 C 40 3, 70 15, 105 8 S 170 2, 205 9 S 265 14, 297 5" /></svg></span>
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-pretty text-lg text-ink-2 lg:mx-0 lg:max-w-[24rem] lg:text-[17px]"> <T>{"Study, work, visit or travel. Pick where and why — we turn it into a clear plan, a written price and a journey you can track."}</T> </p>
              <Link href="/plan" className="btn btn-primary pointer-events-auto mt-7 h-12 px-6"><T>{"Plan my journey"}</T> <Icon name="arrow" size={18} /></Link>
            </div>
          </div>
          <div className="relative z-10 -mx-3 mt-8 flex snap-x gap-3 overflow-x-auto px-3 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:-mt-20 lg:px-8">
            {heroCards.map((c, i) => (
              <Link key={c.href} href={c.href} className="glass-card reveal group w-[80%] shrink-0 snap-start p-5 sm:w-auto" style={{ transitionDelay: `${i * 90}ms` }}>
                <div className="flex items-start justify-between">
                  <span className="clay-tile size-11 text-teal-ink"><Icon name={c.icon} size={22} /></span>
                  <span className="grid size-9 place-items-center rounded-full border border-line text-ink-2 transition group-hover:rotate-[-45deg] group-hover:bg-ink group-hover:text-bg"><Icon name="arrow" size={16} /></span>
                </div>
                <p className="mt-4 font-semibold tracking-tight"><T>{c.title}</T></p>
                <p className="mt-1 text-sm leading-relaxed text-ink-2"><T>{c.text}</T></p>
              </Link>
            ))}
          </div>
          <div className="mt-10 sm:mt-14"><BoardingPass /></div>
          <ul className="reveal mx-auto mt-8 flex max-w-3xl flex-wrap justify-center gap-x-6 gap-y-3 text-sm text-ink-2">
            {promises.map((p, i) => (
              <li key={p.text} className="flex items-center gap-2"><Icon name={p.icon} size={18} className="text-teal-ink" /><span className="mark" style={{ "--i": i } as React.CSSProperties}><T>{p.text}</T></span></li>
            ))}
          </ul>
        </div>
      </section>

      <TrustStrip />
      <FeaturedSlider />

      {/* Services bento */}
      <Section eyebrow="One place for the whole journey" title="Everything between here and there." intro="From the first question to the day you land — admissions, permits, visas, tickets, stays and the safari on your way home.">
        <div className="grid gap-4 md:grid-cols-6">
          <Link href="/study" className="reveal group relative overflow-hidden rounded-[var(--radius)] bg-night imigongo p-7 text-white shadow-[var(--shadow)] dark:border dark:border-line md:col-span-4 md:row-span-2 sm:p-9">
            <div aria-hidden className="absolute -right-16 -top-16 size-72 rounded-full bg-[var(--teal)] opacity-30 blur-3xl transition duration-700 group-hover:opacity-50" />
            <span className="relative grid size-12 place-items-center rounded-2xl bg-white/10 text-[var(--gold)]"><Icon name="study" size={24} /></span>
            <p className="relative mt-16 text-sm font-semibold uppercase tracking-[.14em] text-white/60"><T>{"Study abroad"}</T></p>
            <h3 className="relative mt-2 max-w-md text-3xl font-semibold tracking-[-0.03em] sm:text-4xl"><T>{"The right university, admission and student visa."}</T></h3>
            <p className="relative mt-3 max-w-md text-white/70"><T>{"Course and school choice, applications, scholarships search, the visa file and your pre-departure checklist."}</T></p>
            <span className="relative mt-8 inline-flex items-center gap-2 font-semibold"><T>{"Explore study"}</T> <Icon name="arrow" size={18} className="transition group-hover:translate-x-1" /></span>
          </Link>
          <div className="md:col-span-2"><Feature icon="work" title="Work abroad" text="Work permits and checked job offers — never pay to reserve a job." href="/work" /></div>
          <div className="md:col-span-2"><Feature icon="visa" title="Visit visas" text="Tourism, business and family visits — documents, forms and appointments." href="/visas" /></div>
          <div className="md:col-span-2"><Feature icon="plane" title="Flights" text="Best-fare tickets, one-way, return or multi-city, for one or a whole group." href="/travel#flights" /></div>
          <div className="md:col-span-2"><Feature icon="hotel" title="Hotels & stays" text="Hotels, apartments and student housing near where you need to be." href="/travel#stays" /></div>
          <div className="md:col-span-2"><Feature icon="leaf" title="Rwanda safaris" text="Gorillas, Akagera, Nyungwe and Lake Kivu — for visitors and returning families." href="/travel#rwanda" /></div>
          <div className="md:col-span-3"><Feature icon="map" photo="campus" title="Study & work in Rwanda" text="Coming to Rwanda? Universities, internships and jobs here, with the right permit." href="/study#rwanda" /></div>
          <div className="md:col-span-3"><Feature icon="home" photo="apartment" title="Live abroad" text="Moving for good: residency path, housing, school for children and settling in." href="/plan?for=live" /></div>
        </div>
      </Section>

      {/* Destinations */}
      <Section id="destinations" photo="plane-wing" eyebrow="Where people go" title="Pick a place. See it from here." intro="Live local time, money and language for popular destinations. Tap one to start your plan.">
        <DestinationGrid />
      </Section>

      {/* Regions */}
      <Section id="regions" eyebrow="Explore by region" title="Five regions. One plan from Kigali." intro="See where people go, region by region. Tap one to start your plan with the first city already chosen.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {regions.map((r, i) => (
            <Link key={r.name} href={r.href} className={`region-card reveal ${i < 3 ? "lg:col-span-2" : "lg:col-span-3"} ${i === 4 ? "sm:col-span-2 lg:col-span-3" : ""}`} style={{ transitionDelay: `${i * 70}ms` }}>
              <PhotoSlides names={r.photos} offset={i * 800} sizes="(min-width: 1024px) 50vw, (min-width: 640px) 50vw, 100vw" />
              <span className="region-text">
                <span className="block text-2xl font-semibold tracking-tight"><T>{r.name}</T></span>
                <span className="mt-1 block text-sm text-white/85"><T>{r.cities}</T></span>
              </span>
            </Link>
          ))}
        </div>
      </Section>

      {/* How it works */}
      <Section photo="traveler" eyebrow="How it works" title="Five steps. You see every one." intro="Like tracking a parcel — you always know what is done, what is next and who is on it.">
        <JourneyLine />
      </Section>

      {/* Safety */}
      <section className="cv mx-auto max-w-6xl px-5 pt-24">
        <div className="reveal grid items-center gap-8 overflow-hidden rounded-[36px] border border-line bg-card p-7 shadow-[var(--shadow)] md:grid-cols-[1.1fr_1fr] sm:p-12">
          <div>
            <p className="eyebrow"><T>{"Scam shield"}</T></p>
            <h2 className="mt-3 text-balance text-3xl font-semibold tracking-[-0.03em] sm:text-4xl"><T>{"Real offer, or a trap?"}</T></h2>
            <p className="mt-4 text-lg text-ink-2"><T>{"Fake recruiters and fake schools take money from families every year. Check any offer you received in one minute — free, no sign-up."}</T></p>
            <Link href="/safety" className="btn btn-primary mt-7"><T>{"Check an offer"}</T> <Icon name="shield" size={18} /></Link>
          </div>
          <ul className="space-y-3">
            {["They ask you to pay to 'reserve' a job", "The contract arrives only after you pay", "Pressure: “answer today or lose it”", "A personal phone number instead of a company"].map((t, i) => (
              <li key={t} className="reveal flex items-center gap-3 rounded-2xl bg-bg-2 px-4 py-3.5 text-[15px]" style={{ transitionDelay: `${i * 80}ms` }}>
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#C2412D] text-white"><Icon name="x" size={14} strokeWidth={2.6} /></span><T>{t}</T>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Rwanda */}
      <Section eyebrow="Explore Rwanda" title="Coming home, or visiting? See Rwanda properly." intro="Permits, transport and lodges arranged for visitors, diaspora families and groups. Prices quoted per trip.">
        <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none]">
          {rwandaTrips.map((t, i) => (
            <Link key={t.name} href="/tours" className="card reveal group w-[78%] shrink-0 snap-start overflow-hidden sm:w-[340px]" style={{ transitionDelay: `${i * 70}ms` }}>
              <div className="relative h-40 overflow-hidden bg-bg-2">
                <PhotoSlides names={t.photos} offset={i * 700} sizes="340px" className="absolute inset-0" />
                <span className="glass absolute bottom-3 left-3 rounded-full px-3 py-1 text-xs font-semibold"><T>{t.days}</T></span>
              </div>
              <div className="p-5">
                <h3 className="text-lg font-semibold tracking-tight"><T>{t.name}</T></h3>
                <p className="text-sm text-ink-3"><T>{t.place}</T></p>
                <p className="mt-2 text-[15px] text-ink-2"><T>{t.note}</T></p>
              </div>
            </Link>
          ))}
        </div>
      </Section>

      <Section id="team" eyebrow="Our team" title="The people behind your plan." intro="Real people in Kigali who answer, check and follow your file. Photos and more profiles are on the way.">
        <Team />
      </Section>

      <Section photo="graduate" eyebrow="Reviews" title="From the people we helped." intro="Every review comes from a real client and is checked by our team before it appears.">
        <Reviews />
      </Section>

      {/* FAQ */}
      <Section photo="books" eyebrow="Questions" title="Straight answers.">
        <Faq />
      </Section>

      <CtaBand photo="mara-balloon" />
    </>
  );
}

export default function Home() {
  return <HomeView lang="en" />;
}
