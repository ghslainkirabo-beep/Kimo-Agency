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
      {/* 1 · Hero: one photo, one promise, one search (structure from the user's own Lovable build, 5 Dec 2026) */}
      <section className="pw-hero">
        {/* eslint-disable-next-line @next/next/no-img-element -- licensed photo, see content/photos.ts */}
        <img src="/photos/kigali-1600.webp" srcSet="/photos/kigali-800.webp 800w, /photos/kigali-1600.webp 1600w" sizes="100vw" alt="" fetchPriority="high" className="pw-hero-img" />
        <div className="pw-wrap relative z-10">
          <p className="pw-eyebrow pw-eyebrow-light"><span aria-hidden /><T>{"Rwanda to the world. The world to Rwanda."}</T></p>
          <h1 className="pw-h1"><T>{"Your next chapter,"}</T> <span className="pw-accent"><T>{"without borders."}</T></span></h1>
          <p className="pw-lead"><T>{"Study, work, visit or move — abroad or to Rwanda. Compare your options, talk to a real advisor in Kigali, and get a written price before you pay."}</T></p>
          <HeroSearch />
          <ul className="pw-trust">
            {promises.map((p) => <li key={p.text}><Icon name={p.icon} size={16} /><T>{p.text}</T></li>)}
          </ul>
        </div>
      </section>

      {/* 2 · Places worth exploring — real facts and a side-by-side compare (no invented listings) */}
      <section className="pw-sec">
        <div className="pw-wrap">
          <div className="pw-head">
            <div>
              <p className="pw-eyebrow"><T>{"Go abroad · popular with our clients"}</T></p>
              <h2 className="pw-h2"><T>{"Places worth exploring"}</T></h2>
              <p className="pw-sub"><T>{"Compare the details that matter. Take the next step when you are ready."}</T></p>
            </div>
            <Link href="/destinations" className="pw-pill"><T>{"All 16 countries"}</T><Icon name="arrow" size={15} className="-rotate-45" /></Link>
          </div>
          <CompareDestinations />
        </div>
      </section>

      {/* 3 · Every pathway starts here */}
      <section className="pw-sec pw-sec-sand">
        <div className="pw-wrap">
          <p className="pw-eyebrow"><T>{"One platform. Every pathway."}</T></p>
          <h2 className="pw-h2 max-w-xl"><T>{"Wherever you’re going, start here."}</T></h2>
          <div className="pw-paths">
            {[
              { n: "01", icon: "work", title: "Work", note: "Work permits & checked job offers", href: "/work", go: "Explore work" },
              { n: "02", icon: "study", title: "Study", note: "Universities, admissions & scholarships", href: "/study", go: "Explore study" },
              { n: "03", icon: "visa", title: "Visit", note: "Tourist, business & family visas", href: "/visas", go: "Explore visas" },
              { n: "04", icon: "home", title: "Live", note: "Moving for good & settling in", href: "/plan?for=live", go: "Explore living" },
              { n: "05", icon: "leaf", title: "Rwanda", note: "Gorillas, safaris & coming home", href: "/tours", go: "Explore Rwanda" },
            ].map((p) => (
              <Link key={p.n} href={p.href} className="pw-path group">
                <span className="flex items-start justify-between"><span className="pw-path-ic"><Icon name={p.icon} size={20} /></span><span className="pw-path-n tnum">{p.n}</span></span>
                <span className="pw-path-t"><T>{p.title}</T></span>
                <span className="pw-path-note"><T>{p.note}</T></span>
                <span className="pw-path-go"><T>{p.go}</T><Icon name="arrow" size={15} className="transition group-hover:translate-x-1" /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4 · A bridge, not just a listing site */}
      <section className="pw-sec">
        <div className="pw-wrap pw-bridge">
          <div className="pw-bridge-photo reveal">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/photos/study-grads-1600.webp" alt="" loading="lazy" />
            <div className="pw-bridge-card">
              <p className="font-display text-xl font-bold leading-tight"><T>{"Two directions. One ambition."}</T></p>
              <p className="mt-2 text-[14px] text-ink-2"><T>{"Helping Rwandans go global — and welcoming the world home to Rwanda."}</T></p>
            </div>
          </div>
          <div className="reveal">
            <p className="pw-eyebrow"><T>{"Made for both sides of the journey"}</T></p>
            <h2 className="pw-h2"><T>{"A bridge, not just a listing site."}</T></h2>
            <p className="pw-sub mt-4 max-w-lg"><T>{"KIMO SAFARIS brings real advice and real checks together — whether you are applying to a university abroad, taking a job, or coming home to Rwanda with family."}</T></p>
            <ul className="pw-checks">
              {["A written price and timeline before you pay", "Every job and school offer checked by two advisors", "One advisor from application to arrival", "Our Scam shield: check any offer you received, free"].map((c) => (
                <li key={c}><span><Icon name="check" size={14} strokeWidth={2.6} /></span><T>{c}</T></li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/contact" className="pw-btn pw-btn-lg"><T>{"Talk to an advisor"}</T><Icon name="arrow" size={16} className="-rotate-45" /></Link>
              <Link href="/safety" className="pw-btn-ghost pw-btn-lg"><Icon name="shield" size={16} /><T>{"Check an offer"}</T></Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5 · A clearer way forward */}
      <section className="pw-dark">
        <div className="pw-wrap">
          <div className="pw-head pw-head-dark">
            <div>
              <p className="pw-eyebrow pw-eyebrow-light"><T>{"From possibility to arrival"}</T></p>
              <h2 className="pw-h2 text-white"><T>{"A clearer way forward."}</T></h2>
            </div>
            <p className="max-w-sm text-[15px] text-white/60"><T>{"Less guesswork. More clarity. Every detail and every conversation in one tracked journey."}</T></p>
          </div>
          <ol className="pw-steps">
            {[
              { icon: "globe", t: "Discover", d: "Search pathways and countries matched to your plans." },
              { icon: "doc", t: "Compare", d: "See costs, visa rules, timelines and requirements side by side." },
              { icon: "chat", t: "Connect", d: "Talk to an advisor in Kigali — in English, French or Kinyarwanda." },
              { icon: "plane", t: "Move forward", d: "Applications, visa, flight and arrival — tracked step by step." },
            ].map((s, i) => (
              <li key={s.t} className="reveal" style={{ transitionDelay: `${i * 80}ms` }}>
                <span className="flex items-center justify-between"><span className="pw-step-ic"><Icon name={s.icon} size={18} /></span><span className="tnum text-[12px] text-white/40">0{i + 1}</span></span>
                <span className="pw-step-t"><T>{s.t}</T></span>
                <span className="pw-step-d"><T>{s.d}</T></span>
              </li>
            ))}
          </ol>
        </div>
      </section>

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

      {/* 8 · The horizon is waiting */}
      <section className="pw-cta">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/photos/paris-aerial-sunset-1600.webp" alt="" loading="lazy" />
        <div className="pw-wrap relative z-10">
          <p className="pw-eyebrow pw-eyebrow-light"><T>{"Your horizon is waiting"}</T></p>
          <h2 className="pw-h1 max-w-3xl"><T>{"Let’s make your next move extraordinary."}</T></h2>
          <p className="pw-lead"><T>{"Tell us where you want to go. An advisor replies with a clear plan and a written price."}</T></p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/plan" className="pw-pill pw-pill-light"><T>{"Plan my journey"}</T><Icon name="arrow" size={15} className="-rotate-45" /></Link>
            {company.whatsapp && <a href={`https://wa.me/${company.whatsapp}`} target="_blank" rel="noopener" className="pw-pill pw-pill-glass"><Icon name="chat" size={15} /><T>{"WhatsApp us"}</T></a>}
          </div>
        </div>
      </section>
    </>
  );
}

export default function Home() {
  return <HomeView lang="en" />;
}
