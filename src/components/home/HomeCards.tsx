"use client";
import { useMemo, type ReactNode } from "react";
import { Link, T } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { JobCard } from "@/components/jobs/JobCard";
import { sortJobs, useJobs, useNow } from "@/lib/jobs";
import { destinations, destPhoto, destSlug } from "@/content/site";
import { relocate, scholarships } from "@/content/pathways";

// Home first three sections (15 Dec 2026, the boss):
// 1 Open jobs in Rwanda — the same 4 job cards as Jobs & Gigs (top 4 open), plus View more to /jobs.
// 2 KIMO go abroad — 3 tall cards, no switch/tabs: Work abroad, Live / relocate, Study.
// 3 Our services — 4 tall cards: 1st Visa assistant (passport, CV/cover letter, other essential documents).
// Colours borrow ~40% from the second developer's zip (deep blue #0B3B70, dark blue #062647,
// gold #D4AF37) inside our own design. Data: the site's built-in jobs; staff-posted jobs join automatically.

const PHOTO: Record<string, string> = { ca: "px-toronto", de: "px-berlin", gb: "px-london", ae: "px-dubai", fr: "paris-aerial-sunset", us: "new-york", au: "sydney" };
const photoOf = (code: string) => PHOTO[code] ?? destPhoto[code] ?? "jet-sky";

function Photo({ name }: { name: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- licensed photos, see content/photos.ts
  return <img src={`/photos/${name}-800.webp`} srcSet={`/photos/${name}-800.webp 800w, /photos/${name}-1600.webp 1600w`} sizes="(min-width: 1024px) 33vw, 85vw" alt="" loading="lazy" decoding="async" />;
}

function Head({ eyebrow, title, intro }: { eyebrow: string; title: string; intro: string }) {
  return (
    <div className="kc-head">
      <p className="lv-eyebrow"><T>{eyebrow}</T></p>
      <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-[2.6rem] sm:leading-[1.05]"><T>{title}</T></h2>
      <p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed text-[var(--lv-muted)]"><T>{intro}</T></p>
    </div>
  );
}

function TallCard({ photo, badge, title, where, text, points, href, cta, href2, cta2 }: {
  photo: string; badge: string; title: string; where: string; text: string; points: string[];
  href: string; cta: string; href2?: string; cta2?: string;
}) {
  return (
    <article className="tall-card">
      <div className="tall-photo"><Photo name={photo} /><span className="tall-badge"><T>{badge}</T></span></div>
      <div className="tall-body">
        <h3 className="tall-title"><T>{title}</T></h3>
        <p className="tall-where"><T>{where}</T></p>
        <p className="tall-text"><T>{text}</T></p>
        <ul className="tall-points">
          {points.map((p) => <li key={p}><Icon name="check" size={14} strokeWidth={2.6} /><span><T>{p}</T></span></li>)}
        </ul>
        <div className="tall-acts">
          <Link href={href} className="tall-btn tall-btn-main"><T>{cta}</T><Icon name="arrow" size={15} className="-rotate-45" /></Link>
          {href2 && cta2 && <Link href={href2} className="tall-btn tall-btn-ghost"><T>{cta2}</T></Link>}
        </div>
      </div>
    </article>
  );
}

export function HomeCards() {
  const now = useNow();
  const rw = useJobs("rwanda");
  const top4 = useMemo(() => sortJobs(rw.jobs ?? [], now).open.slice(0, 4), [rw.jobs, now]);
  const workCountries = destinations.filter((d) => d.for.includes("work"));
  const workWhere = workCountries.map((d) => d.country).join(" · ");
  const livePoints = relocate.slice(0, 3).map((c) => `${c.country} — ${c.benefits[0]}`);
  const studyPoints = scholarships.slice(0, 3).map((s) => `${s.country} — ${s.name}`);

  return (
    <div className="lv kc-wrap">
      {/* 1 · Open jobs in Rwanda: the same JobCards as the Jobs & Gigs page, top 4 open. */}
      <section id="jobs-rwanda" className="kc reveal">
        <Head eyebrow="Jobs · Gigs · in Rwanda" title="Open jobs in Rwanda." intro="The top open jobs and gigs in Rwanda, checked by our team. Tap Apply on any card — more jobs are on the Jobs & Gigs page." />
        <div className="jb-grid home-jobs">
          {top4.length ? top4.map((j) => <JobCard key={j.id} job={j} now={now} />)
            : <p className="jb-empty"><T>{"No open job here right now. See the Jobs & Gigs page for the full list."}</T></p>}
        </div>
        <div className="kc-open">
          <Link href="/jobs" className="kc-open-btn"><T>{"View more jobs & gigs"}</T><Icon name="arrow" size={16} className="-rotate-45" /></Link>
        </div>
      </section>

      {/* 2 · KIMO go abroad: 3 tall cards, no switch. */}
      <section id="abroad" className="kc reveal">
        <Head eyebrow="KIMO go abroad" title="Work, live or study abroad." intro="Three ways out of Rwanda, each with its own page, documents and checked offers. Pick the card that fits you." />
        <div className="tall-grid tall-grid-3">
          <TallCard photo="px-dubai" badge="Work abroad" title="Work abroad" where={workWhere}
            text="Checked jobs and countries where KIMO helps with the work permit, the contract and the flight."
            points={["Employer and contract confirmed before you go", "Work permits for Canada, Europe and the Gulf", "The price in writing before you pay"]}
            href="/jobs/abroad" cta="Jobs abroad" href2="/work" cta2="Work abroad guide" />
          <TallCard photo="px-toronto" badge="Live & relocate" title="Live abroad" where="Canada · Germany · United Kingdom · France"
            text="Move and settle: residence routes, the documents every country asks for, and help with each form."
            points={livePoints}
            href="/relocate" cta="Live & relocate" href2="/plan?for=live" cta2="Plan my move" />
          <TallCard photo="px-students" badge="Study" title="Study abroad" where="United Kingdom · Germany · United States · Türkiye"
            text="Scholarships and study offers, each linked to its official page — plus help to prepare a strong application."
            points={studyPoints}
            href="/scholarships" cta="All scholarships" href2="/study" cta2="Study guide" />
        </div>
      </section>

      {/* 3 · Our services: 4 tall cards. 1st = Visa assistant. */}
      <section id="services" className="kc reveal">
        <Head eyebrow="Our services" title="Our services." intro="The papers and the travel, done with an advisor. One place for documents, flights, stays and Rwanda trips." />
        <div className="tall-grid tall-grid-4">
          <TallCard photo="passport-stamps" badge="Visa assistant" title="Visa assistant" where="Passport · CV / cover letter · essential documents"
            text="We check which visa fits, list every document, and help you prepare the full file for the embassy."
            points={["Passport — new or renewal, prepared and submitted", "CV and cover letter that fit the job or school", "Other essential documents: police clearance, certificates, translations"]}
            href="/documents" cta="Visa & documents" href2="/visas" cta2="Visa finder" />
          <TallCard photo="airport" badge="Travel" title="Flights" where="One-way · return · multi-city"
            text="Best-fare tickets for one person or a whole group. An advisor sends real fares, usually the same working day."
            points={["Written price before you pay", "Reschedules and refunds explained clearly", "Group and student fares on request"]}
            href="/travel#flights" cta="Ask for fares" href2="/plan" cta2="Plan in a minute" />
          <TallCard photo="px-office" badge="Stays" title="Hotels & stays" where="Kigali · abroad · near your school or job"
            text="Hotels, apartments and student housing near where you need to be — checked before you book."
            points={["Near your employer, school or family", "Student housing near universities", "Short and long stays"]}
            href="/travel#stays" cta="Find a stay" href2="/contact" cta2="Talk to an advisor" />
          <TallCard photo="gorilla-rwanda" badge="Rwanda trips" title="Rwanda trips & safaris" where="Gorillas · Akagera · Nyungwe · Lake Kivu"
            text="For visitors and returning families: gorillas, savannah, forest and lake — planned with you, priced in writing."
            points={["Gorilla permits and park guides arranged", "Family and returning-home trips", "Fair prices, no hidden extras"]}
            href="/tours" cta="See trips" href2="/plan" cta2="Plan my journey" />
        </div>
      </section>
    </div>
  );
}
