import { languages } from "@/i18n/meta";
import type { Locale } from "@/i18n/config";
import { faqPage, ldJson } from "@/lib/schema";
import type { Metadata } from "next";
import { Link, T } from "@/i18n/client";
import { BoardingPass } from "@/components/BoardingPass";
import { JourneyLine } from "@/components/JourneyLine";
import { Icon } from "@/components/Icon";
import { Faq, Feature, Section } from "@/components/ui";
import { Reviews } from "@/components/Reviews";
import { Team } from "@/components/Team";
import { Shelf } from "@/components/Shelf";
import { FeaturedSlider } from "@/components/FeaturedSlider";
import { HeroSearch } from "@/components/home/HeroSearch";
import { CompareDestinations } from "@/components/home/CompareDestinations";
import { company } from "@/content/site";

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
      {/* The home page of the user's own Lovable build "Rwanda Global Pathways" (5 Dec 2026), ported section by section; KIMO's own sections follow. */}
      <section className="lv relative isolate overflow-hidden bg-[var(--lv-dark)] text-[var(--lv-on-dark)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/photos/lv-hero-1600.webp" srcSet="/photos/lv-hero-800.webp 800w, /photos/lv-hero-1600.webp 1600w" sizes="100vw" alt="" fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover object-center" />
        <div className="lv-scrim absolute inset-0 -z-10" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-64 bg-gradient-to-t from-[var(--lv-dark-60)] to-transparent" />
        <div className="mx-auto flex min-h-[820px] max-w-7xl flex-col justify-center px-4 pb-16 pt-32 sm:px-6 lg:min-h-[860px] lg:px-8 lg:pb-20 lg:pt-36">
          <div className="max-w-4xl">
            <div className="mb-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-white/75 lv-in">
              <span className="h-px w-8 bg-[var(--lv-sun)]" /><T>{"Rwanda to the world. The world to Rwanda."}</T>
            </div>
            <h1 className="lv-in max-w-3xl font-display text-[2.85rem] font-bold leading-[1.02] tracking-[-0.045em] sm:text-6xl lg:text-[5.25rem]" style={{ animationDelay: ".08s" }}>
              <T>{"Your next chapter,"}</T> <span className="text-[var(--lv-sun)]"><T>{"without borders."}</T></span>
            </h1>
            <p className="lv-in mt-6 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg" style={{ animationDelay: ".16s" }}>
              <T>{"Discover work, study, and relocation opportunities in one place. Compare your options, connect with advisors, and move with confidence."}</T>
            </p>
          </div>
          <div className="lv-in" style={{ animationDelay: ".24s" }}><HeroSearch /></div>
          <div className="lv-in mt-8 flex flex-wrap gap-x-8 gap-y-3 text-xs text-white/65 sm:text-sm" style={{ animationDelay: ".32s" }}>
            <span className="inline-flex items-center gap-2"><Icon name="shield" size={16} className="text-[var(--lv-sun)]" /><T>{"Curated opportunities"}</T></span>
            <span className="inline-flex items-center gap-2"><Icon name="globe" size={16} className="text-[var(--lv-sun)]" /><T>{"Two-way global mobility"}</T></span>
            <span className="inline-flex items-center gap-2"><Icon name="users" size={16} className="text-[var(--lv-sun)]" /><T>{"Human guidance at every step"}</T></span>
            <span className="inline-flex items-center gap-2"><Icon name="doc" size={16} className="text-[var(--lv-sun)]" /><T>{"A written price before you pay"}</T></span>
          </div>
        </div>
      </section>

      {/* back by request (5 Dec 2026): the auto-sliding featured card under the hero photo */}
      <div className="lv pt-10 sm:pt-14"><FeaturedSlider /></div>

      <section className="lv scroll-mt-20 py-16 sm:py-20" aria-labelledby="opportunity-results">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="lv-eyebrow"><T>{"Go abroad · popular with our clients"}</T></p>
              <h2 id="opportunity-results" className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl"><T>{"Opportunities worth exploring"}</T></h2>
              <p className="mt-2 text-sm text-[var(--lv-muted)]"><T>{"Compare the details that matter. Take the next step when you are ready."}</T></p>
            </div>
            <Link href="/destinations" className="lv-btn-outline self-start sm:self-auto"><T>{"View all destinations"}</T><Icon name="arrow" size={15} className="-rotate-45" /></Link>
          </div>
          <div className="mt-8"><CompareDestinations /></div>
        </div>
      </section>

      <section className="lv bg-[var(--lv-warm)] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="lv-eyebrow"><T>{"One platform. Every pathway."}</T></p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-5xl"><T>{"Wherever you’re going, start here."}</T></h2>
          </div>
          <div className="lv-paths mt-10 grid overflow-hidden rounded-3xl border border-[var(--lv-border)] bg-[var(--lv-card)] md:grid-cols-3">
            {[
              { icon: "work", label: "Work", note: "Careers & sponsored roles", href: "/work", go: "Explore work" },
              { icon: "study", label: "Study", note: "Degrees & scholarships", href: "/study", go: "Explore study" },
              { icon: "home", label: "Live", note: "Visas & relocation", href: "/destinations", go: "Explore live" },
            ].map((p, i) => (
              <Link key={p.label} href={p.href} className="group relative border-b border-[var(--lv-border)] p-7 transition-colors last:border-b-0 hover:bg-[var(--lv-secondary-70)] md:border-b-0 md:border-r md:p-9 md:last:border-r-0">
                <div className="flex items-start justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--lv-primary-10)] text-[var(--lv-primary)]"><Icon name={p.icon} size={20} /></span>
                  <span className="text-xs font-semibold text-[var(--lv-muted)]">0{i + 1}</span>
                </div>
                <h3 className="mt-12 font-display text-3xl font-bold"><T>{p.label}</T></h3>
                <p className="mt-2 text-sm text-[var(--lv-muted)]"><T>{p.note}</T></p>
                <span className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[var(--lv-primary)]"><T>{p.go}</T><Icon name="arrow" size={16} className="transition-transform group-hover:translate-x-1" /></span>
              </Link>
            ))}
          </div>
          {/* KIMO adds: the other doors, in the same quiet style */}
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {[
              { icon: "visa", label: "Visit visas", href: "/visas" },
              { icon: "leaf", label: "Rwanda trips & safaris", href: "/tours" },
              { icon: "plane", label: "Flights & stays", href: "/travel" },
            ].map((p) => (
              <Link key={p.href} href={p.href} className="group flex items-center gap-3 rounded-2xl border border-[var(--lv-border)] bg-[var(--lv-card)] px-5 py-4 text-sm font-semibold transition-colors hover:bg-[var(--lv-secondary-70)]">
                <span className="flex size-9 items-center justify-center rounded-xl bg-[var(--lv-primary-10)] text-[var(--lv-primary)]"><Icon name={p.icon} size={17} /></span>
                <T>{p.label}</T><Icon name="arrow" size={15} className="ml-auto text-[var(--lv-primary)] transition-transform group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="lv py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-20 lg:px-8">
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/photos/lv-scholars-1600.webp" srcSet="/photos/lv-scholars-800.webp 800w, /photos/lv-scholars-1600.webp 1600w" sizes="(min-width: 1024px) 50vw, 100vw" alt="" loading="lazy" className="aspect-[4/4.5] w-full rounded-3xl object-cover sm:aspect-[5/4] lg:aspect-[4/4.5]" />
            <div className="absolute bottom-5 left-5 right-5 rounded-2xl bg-[var(--lv-bg-95)] p-5 shadow-lg backdrop-blur sm:bottom-7 sm:left-7 sm:right-auto sm:max-w-xs">
              <p className="font-display text-xl font-bold"><T>{"Two directions. One ambition."}</T></p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--lv-muted)]"><T>{"Helping Rwandans go global and global talent feel at home in Rwanda."}</T></p>
            </div>
          </div>
          <div>
            <p className="lv-eyebrow"><T>{"Made for both sides of the journey"}</T></p>
            <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight sm:text-5xl"><T>{"A bridge, not just a listing site."}</T></h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--lv-muted)]"><T>{"KIMO SAFARIS brings discovery and real human support together, whether you are pursuing a scholarship overseas, hiring in Kigali, or making Rwanda your new home."}</T></p>
            <ul className="mt-8 space-y-4">
              {["Clear visa, funding, and timeline details upfront", "Side-by-side comparisons before you commit", "Dedicated guidance from application to arrival", "Every job and school offer checked — and a free Scam shield"].map((c) => (
                <li key={c} className="flex items-start gap-3 text-sm font-medium sm:text-base">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--lv-primary-10)] text-[var(--lv-primary)]"><Icon name="check" size={12} strokeWidth={2.6} /></span><T>{c}</T>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/contact" className="lv-btn px-6"><T>{"Talk to a mobility advisor"}</T><Icon name="arrow" size={16} className="-rotate-45" /></Link>
              <Link href="/safety" className="lv-btn-outline"><Icon name="shield" size={15} /><T>{"Check an offer"}</T></Link>
            </div>
          </div>
        </div>
      </section>

      <section className="lv bg-[var(--lv-dark)] py-16 text-[var(--lv-on-dark)] sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="lv-eyebrow text-[var(--lv-sun)]"><T>{"From possibility to arrival"}</T></p>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-5xl"><T>{"A clearer way forward."}</T></h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-white/60"><T>{"Less guesswork. More clarity. Every detail and every conversation in one connected journey."}</T></p>
          </div>
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: "map", t: "Discover", d: "Search curated pathways matched to your ambitions and destination." },
              { icon: "doc", t: "Compare", d: "See funding, visa support, timelines, and requirements side by side." },
              { icon: "chat", t: "Connect", d: "Apply directly or speak with an advisor about your best next step." },
              { icon: "plane", t: "Move forward", d: "Navigate applications, travel, and arrival with one dedicated team." },
            ].map((s, i) => (
              <div key={s.t} className="border-t border-white/20 pt-6">
                <div className="flex items-center justify-between"><Icon name={s.icon} size={20} className="text-[var(--lv-sun)]" /><span className="text-xs text-white/40">0{i + 1}</span></div>
                <h3 className="mt-8 font-display text-xl font-bold"><T>{s.t}</T></h3>
                <p className="mt-3 text-sm leading-relaxed text-white/60"><T>{s.d}</T></p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* KIMO adds: services, Scam shield, team, reviews and questions — in the same fonts */}
      <div className="lv lv-kimo">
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

      </div>

      <section className="lv relative isolate overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/photos/lv-horizon-1600.webp" srcSet="/photos/lv-horizon-800.webp 800w, /photos/lv-horizon-1600.webp 1600w" sizes="100vw" alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div className="lv-scrim absolute inset-0 -z-10" />
        <div className="mx-auto max-w-7xl px-4 py-24 text-[var(--lv-on-dark)] sm:px-6 sm:py-32 lg:px-8">
          <div className="max-w-2xl">
            <p className="lv-eyebrow text-[var(--lv-sun)]"><T>{"Your horizon is waiting"}</T></p>
            <h2 className="mt-5 font-display text-4xl font-bold leading-tight tracking-tight sm:text-6xl"><T>{"Let’s make your next move extraordinary."}</T></h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75"><T>{"Tell us where you want to go. We’ll help you find the pathway that gets you there."}</T></p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/plan" className="lv-btn-light"><T>{"Plan my journey"}</T><Icon name="arrow" size={16} className="-rotate-45" /></Link>
              {company.whatsapp && <a href={`https://wa.me/${company.whatsapp}`} target="_blank" rel="noopener" className="lv-btn-glass"><Icon name="chat" size={15} /><T>{"WhatsApp us"}</T></a>}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export default function Home() {
  return <HomeView lang="en" />;
}
