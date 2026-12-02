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
import { RowArrows } from "@/components/RowArrows";
import { HeroPlaylist } from "@/components/HeroPlaylist";
import { Team } from "@/components/Team";
import { Shelf } from "@/components/Shelf";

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
      <section className="sky relative overflow-hidden pb-6 pt-20 sm:pb-10 sm:pt-28">
        <div className="mx-auto max-w-6xl px-3 sm:px-5">
          <div className="relative">
            <HeroPlaylist className="h-[66svh] min-h-[500px] w-full sm:h-[60vh] sm:min-h-[480px] lg:max-h-[660px]" />
            <div aria-hidden className="clay-fade pointer-events-none absolute inset-y-0 left-0 hidden w-[52%] rounded-l-[40px] lg:block" />
            <div className="hero-over absolute inset-x-0 bottom-0 z-10 mx-auto max-w-3xl px-5 pb-7 text-center sm:relative sm:mt-7 sm:px-2 sm:pb-0 lg:pointer-events-none lg:absolute lg:inset-x-auto lg:bottom-auto lg:left-12 lg:top-12 lg:mt-0 lg:max-w-[31rem] lg:px-0 lg:text-left">
              <p className="eyebrow" style={{ animation: "pop .5s both" }}><T>{"Kigali · to anywhere"}</T></p>
              <h1 className="mt-4 text-balance text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.045em] sm:text-7xl lg:text-[4.1rem]"> <T>{"Your world,"}</T> <span className="relative inline-block"><span className="bg-gradient-to-r from-[var(--teal-ink)] to-[var(--gold)] bg-clip-text text-transparent"><T>{"planned in Kigali."}</T></span><svg aria-hidden className="squiggle" viewBox="0 0 300 16" preserveAspectRatio="none"><path d="M3 11 C 40 3, 70 15, 105 8 S 170 2, 205 9 S 265 14, 297 5" /></svg></span>
              </h1>
              <p className="mx-auto mt-4 max-w-xl text-pretty text-[17px] text-ink-2 sm:mt-5 sm:text-lg lg:mx-0 lg:max-w-[24rem] lg:text-[17px]"> <T>{"Study, work, visit or travel. Pick where and why — we turn it into a clear plan, a written price and a journey you can track."}</T> </p>
              <Link href="/plan" className="btn btn-primary pointer-events-auto mt-5 h-12 px-6 sm:mt-7"><T>{"Plan my journey"}</T> <Icon name="arrow" size={18} /></Link>
            </div>
          </div>
          <div className="relative z-10 -mx-3 mt-6 flex snap-x gap-3 overflow-x-auto px-3 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:-mt-20 lg:px-8">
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
          <RowArrows className="sm:hidden" />
          <ul className="reveal mx-auto mt-5 flex max-w-3xl sm:mt-8 flex-wrap justify-center gap-x-6 gap-y-3 text-sm text-ink-2">
            {promises.map((p, i) => (
              <li key={p.text} className="flex items-center gap-2"><Icon name={p.icon} size={18} className="text-teal-ink" /><span className="mark" style={{ "--i": i } as React.CSSProperties}><T>{p.text}</T></span></li>
            ))}
          </ul>
        </div>
      </section>

      <TrustStrip />
      <FeaturedSlider />

      {/* Shelf 1 — where to (doors, places, regions, Rwanda trips) */}
      <Section className="haze home-tight" id="doors" eyebrow="Where to?" title="Pick your way.">
        <Shelf label="Where to" panels={[
          { id: "doors", label: "Your door", icon: "pin", intro: "Leaving Rwanda, or coming home? Choose your door — everything after it is about your journey only.", content: (<>
        <div className="shelf-row grid gap-4 md:grid-cols-2">
          {[
            { href: "/destinations", photo: "passport-stamps" as const, kicker: "Going abroad", title: "Study, work, visit or move — anywhere.", note: "16 countries, region by region, each with its own page." },
            { href: "/travel#rwanda", photo: "kigali" as const, kicker: "Coming to Rwanda", title: "Safaris, family visits, study and work here.", note: "Gorillas, Akagera, Nyungwe, Lake Kivu and Kigali." },
          ].map((d, i) => (
            <Link key={d.href} href={d.href} className="region-card door-card">
              <PhotoSlides names={[d.photo]} sizes="(min-width: 768px) 50vw, 100vw" />
              <span className="region-text">
                <span className="block text-xs font-semibold uppercase tracking-[.16em] text-white/80"><T>{d.kicker}</T></span>
                <span className="mt-1 block text-2xl font-semibold tracking-tight sm:text-3xl"><T>{d.title}</T></span>
                <span className="mt-1 block text-sm text-white/85"><T>{d.note}</T></span>
                <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-[#1D1D1F]"><T>{"Open"}</T> <Icon name="arrow" size={16} /></span>
              </span>
            </Link>
          ))}
        </div>
        <p className="mt-5 text-center text-ink-2"><T>{"Not sure where to start?"}</T> <Link href="/compass" className="font-semibold text-[var(--link)] hover:underline"><T>{"Try the Journey Compass"}</T> →</Link></p>
          </>) },
          { id: "places", label: "Places", icon: "globe", intro: "Live local time, money and language for popular destinations. Tap one to start your plan.", content: <div id="destinations" className="shelf-row-host"><DestinationGrid /></div> },
          { id: "regions", label: "Regions", icon: "map", intro: "Five regions, one plan from Kigali. Tap one to start with the first city already chosen.", content: (<div id="regions">
        <div className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0 lg:pb-0">
          {regions.map((r, i) => (
            <Link key={r.name} href={r.href} className="region-card aspect-[4/5] w-[78%] shrink-0 snap-start sm:w-[44%] lg:w-auto">
              <PhotoSlides names={r.photos} offset={i * 800} sizes="(min-width: 1024px) 50vw, (min-width: 640px) 50vw, 100vw" />
              <span className="region-text">
                <span className="block text-xl font-semibold tracking-tight"><T>{r.name}</T></span>
                <span className="mt-1 block text-sm text-white/85"><T>{r.cities}</T></span>
              </span>
            </Link>
          ))}
        </div>
          </div>) },
          { id: "rwanda", label: "Rwanda", icon: "leaf", intro: "Coming home, or visiting? Permits, transport and lodges arranged for visitors, diaspora families and groups.", content: (<>
        <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none]">
          {rwandaTrips.map((t, i) => (
            <Link key={t.name} href="/tours" className="card group flex w-[78%] shrink-0 snap-start flex-col overflow-hidden sm:w-[340px]">
              <span aria-hidden className="fc-bg fc-one"><PhotoSlides names={t.photos} offset={i * 700} sizes="340px" className="absolute inset-0" /></span>
              <div className="relative h-40">
                <span className="glass absolute bottom-3 left-3 rounded-full px-3 py-1 text-xs font-semibold"><T>{t.days}</T></span>
              </div>
              <div className="flex-1 p-5">
                <h3 className="text-lg font-semibold tracking-tight"><T>{t.name}</T></h3>
                <p className="mt-0.5 flex items-center gap-1 text-sm text-ink-3"><Icon name="pin" size={14} /><T>{t.place}</T></p>
                <p className="mt-2 text-[15px] text-ink-2"><T>{t.note}</T></p>
              </div>
              <span className="fc-foot"><span className="fc-note"><Icon name="shield" size={14} /> <T>{"Written price first"}</T></span><span className="fc-go"><T>{"See trips"}</T> <Icon name="arrow" size={15} /></span></span>
            </Link>
          ))}
        </div>
          </>) },
        ]} />
      </Section>

      {/* Shelf 2 — what we do (services, one-minute plan, how it works) */}
      <Section className="home-tight" eyebrow="One place for the whole journey" title="Everything between here and there.">
        <Shelf label="What we do" panels={[
          { id: "services", label: "Services", icon: "study", intro: "From the first question to the day you land — admissions, permits, visas, tickets, stays and the safari on your way home.", content: (<>
        <div className="shelf-row grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div><Feature morph icon="study" tone="night" badge="Abroad" tags={["Admissions", "Scholarships", "Student visa"]} title="Study abroad" text="The right university, admission and student visa — applications, scholarships search and your pre-departure checklist." href="/study" /></div>
          <div><Feature morph icon="work" badge="Abroad" tags={["Work permits", "Checked offers"]} title="Work abroad" text="Work permits and checked job offers — never pay to reserve a job." href="/work" /></div>
          <div><Feature morph icon="visa" badge="Visas" tags={["Tourism", "Business", "Family"]} title="Visit visas" text="Tourism, business and family visits — documents, forms and appointments." href="/visas" /></div>
          <div><Feature icon="plane" badge="Travel" tags={["One-way", "Return", "Groups"]} title="Flights" text="Best-fare tickets, one-way, return or multi-city, for one or a whole group." href="/travel#flights" /></div>
          <div><Feature icon="hotel" badge="Travel" tags={["Hotels", "Apartments"]} title="Hotels & stays" text="Hotels, apartments and student housing near where you need to be." href="/travel#stays" /></div>
          <div><Feature icon="leaf" badge="Rwanda" tags={["Gorillas", "Akagera", "Kivu"]} title="Rwanda safaris" text="Gorillas, Akagera, Nyungwe and Lake Kivu — for visitors and returning families." href="/travel#rwanda" /></div>
          <div><Feature icon="map" photo="campus" badge="Rwanda" tags={["Universities", "Internships"]} title="Study & work in Rwanda" text="Coming to Rwanda? Universities, internships and jobs here, with the right permit." href="/study#rwanda" /></div>
          <div><Feature icon="home" photo="apartment" badge="Abroad" tags={["Residency", "Housing", "Schools"]} title="Live abroad" text="Moving for good: residency path, housing, school for children and settling in." href="/plan?for=live" /></div>
        </div>
          </>) },
          { id: "plan", label: "Plan in a minute", icon: "plane", content: <BoardingPass /> },
          { id: "how", label: "How it works", icon: "clock", intro: "Five steps, like tracking a parcel — you always know what is done, what is next and who is on it.", content: <JourneyLine /> },
        ]} />
      </Section>

      {/* Shelf 3 — why trust us (scam shield, team, reviews, questions) */}
      <Section className="haze home-tight" id="team" eyebrow="Why KIMO" title="Real people. Real checks.">
        <Shelf label="Why KIMO" panels={[
          { id: "scam", label: "Scam shield", icon: "shield", content: (<>
        <div className="reveal grid items-center gap-8 overflow-hidden rounded-[36px] border border-line bg-card p-7 shadow-[var(--shadow)] md:grid-cols-[1.1fr_1fr] sm:p-12">
          <div>
            <p className="eyebrow"><T>{"Scam shield"}</T></p>
            <h2 className="mt-3 text-balance text-3xl font-semibold tracking-[-0.03em] sm:text-4xl"><T>{"Real offer, or a trap?"}</T></h2>
            <p className="mt-4 text-lg text-ink-2"><T>{"Fake recruiters and fake schools take money from families every year. Check any offer you received in one minute — free, no sign-up."}</T></p>
            <Link href="/safety" className="btn btn-primary mt-7"><T>{"Check an offer"}</T> <Icon name="shield" size={18} /></Link>
          </div>
          <ul className="shelf-row-m space-y-3">
            {["They ask you to pay to 'reserve' a job", "The contract arrives only after you pay", "Pressure: “answer today or lose it”", "A personal phone number instead of a company"].map((t, i) => (
              <li key={t} className="reveal flex items-center gap-3 rounded-2xl bg-bg-2 px-4 py-3.5 text-[15px]">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#C2412D] text-white"><Icon name="x" size={14} strokeWidth={2.6} /></span><T>{t}</T>
              </li>
            ))}
          </ul>
        </div>
          </>) },
          { id: "team", label: "Our team", icon: "users", intro: "Real people in Kigali who answer, check and follow your file. Photos and more profiles are on the way.", content: <Team /> },
          { id: "reviews", label: "Reviews", icon: "heart", intro: "Every review comes from a real client and is checked by our team before it appears.", content: <Reviews /> },
          { id: "faq", label: "Questions", icon: "chat", content: <Faq /> },
        ]} />
      </Section>

      <CtaBand photo="mara-balloon" />
    </>
  );
}

export default function Home() {
  return <HomeView lang="en" />;
}
