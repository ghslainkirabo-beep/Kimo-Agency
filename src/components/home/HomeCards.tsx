"use client";
import { useMemo, type ReactNode } from "react";
import { Link, T } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { Shelf } from "@/components/Shelf";
import { AutoRail } from "./AutoRail";
import { JobCard } from "@/components/jobs/JobCard";
import { sortJobs, timeLeft, useJobs, useNow } from "@/lib/jobs";
import { destinations, destPhoto, destSlug } from "@/content/site";
import { docServices, relocate, relocateDocs, scholarships } from "@/content/pathways";

// Home (5 Dec 2026, the boss: "this tabbed card must lead the home page"): four big tabbed cards —
// jobs in Rwanda, abroad (work / live / study), documents, and our other services.

const PHOTO: Record<string, string> = { ca: "px-toronto", de: "px-berlin", gb: "px-london", ae: "px-dubai", fr: "paris-aerial-sunset", us: "new-york", au: "sydney" };
const photoOf = (code: string) => PHOTO[code] ?? destPhoto[code] ?? "jet-sky";

function KCard({ id, eyebrow, title, intro, children }: { id: string; eyebrow: string; title: string; intro: string; children: ReactNode }) {
  return (
    <section id={id} className="kc reveal">
      <div className="kc-head">
        <p className="lv-eyebrow"><T>{eyebrow}</T></p>
        <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-[2.6rem] sm:leading-[1.05]"><T>{title}</T></h2>
        <p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed text-[var(--lv-muted)]"><T>{intro}</T></p>
      </div>
      <div className="kc-panel">{children}</div>
    </section>
  );
}

function Open({ href, children }: { href: string; children: ReactNode }) {
  return <div className="kc-open"><Link href={href} className="kc-open-btn">{children}<Icon name="arrow" size={16} className="-rotate-45" /></Link></div>;
}

function Empty({ text, href, cta }: { text: string; href: string; cta: string }) {
  return (
    <div className="kc-empty">
      <Icon name="work" size={22} />
      <p><T>{text}</T></p>
      <Link href={href} className="kc-open-btn kc-open-btn-sm"><T>{cta}</T><Icon name="arrow" size={14} /></Link>
    </div>
  );
}

function Photo({ name, alt = "" }: { name: string; alt?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- licensed photos, see content/photos.ts
  return <img src={`/photos/${name}-800.webp`} srcSet={`/photos/${name}-800.webp 800w, /photos/${name}-1600.webp 1600w`} sizes="(min-width: 1024px) 33vw, 85vw" alt={alt} loading="lazy" decoding="async" />;
}

export function HomeCards() {
  const now = useNow();
  const rw = useJobs("rwanda"), ab = useJobs("abroad");
  const r = useMemo(() => sortJobs(rw.jobs ?? [], now), [rw.jobs, now]);
  const a = useMemo(() => sortJobs(ab.jobs ?? [], now), [ab.jobs, now]);
  const soon = r.open.filter((j) => timeLeft(j.deadline, now).soon);
  const workCountries = destinations.filter((d) => d.for.includes("work"));

  return (
    <div className="lv kc-wrap">
      {/* 1 · Jobs in Rwanda */}
      <KCard id="jobs-rwanda" eyebrow="Jobs in Rwanda" title="Open jobs, posted by our team." intro="Every job is posted by a KIMO staff member after the employer confirms it. Open jobs come first, with the time left before they close.">
        <Shelf label="Jobs in Rwanda" panels={[
          { id: "rw-open", label: "Open now", icon: "work", content: rw.jobs === null ? <div className="kc-skel" /> : r.open.length ? (
            <AutoRail label="Open jobs in Rwanda">{r.open.slice(0, 8).map((j) => <JobCard key={j.id} job={j} now={now} compact />)}</AutoRail>
          ) : <Empty text="No open jobs in Rwanda right now — new ones are posted as soon as employers confirm them." href="/plan?for=work" cta="Tell me when one fits" /> },
          { id: "rw-soon", label: "Closing soon", icon: "clock", content: rw.jobs === null ? <div className="kc-skel" /> : soon.length ? (
            <AutoRail label="Jobs closing soon">{soon.map((j) => <JobCard key={j.id} job={j} now={now} compact />)}</AutoRail>
          ) : <Empty text="Nothing closes in the next 3 days." href="/jobs" cta="See every job" /> },
          { id: "rw-closed", label: "Recently closed", icon: "doc", content: rw.jobs === null ? <div className="kc-skel" /> : r.closed.length ? (
            <AutoRail label="Recently closed jobs">{r.closed.slice(0, 6).map((j) => <JobCard key={j.id} job={j} now={now} compact />)}</AutoRail>
          ) : <Empty text="No closed jobs yet." href="/jobs" cta="See every job" /> },
        ]} />
        <Open href="/jobs"><T vars={{ n: r.open.length }}>{"View all jobs in Rwanda ({n} open)"}</T></Open>
      </KCard>

      {/* 2 · Abroad: work / live / study */}
      <KCard id="abroad" eyebrow="Go abroad" title="Work, live or study abroad." intro="Switch between work, living and study. Each one moves through the countries and offers on its own — tap any slide, or open the full list.">
        <Shelf label="Abroad" panels={[
          { id: "ab-work", label: "Work", icon: "work", content: (<>
            <AutoRail label="Work abroad">
              {[...a.open.slice(0, 6).map((j) => <JobCard key={j.id} job={j} now={now} compact />),
                ...workCountries.map((d) => (
                  <Link key={d.code} href={`/destinations/${destSlug(d.country)}`} className="kc-slide">
                    <Photo name={photoOf(d.code)} />
                    <span className="kc-slide-in">
                      <span className="kc-tag"><span className={`fi fi-${d.code} rounded-[2px]`} /> <T>{"Work"}</T></span>
                      <span className="kc-slide-t"><T>{d.country}</T></span>
                      <span className="kc-slide-s"><T>{d.city}</T> · {d.currency} · <T>{d.language}</T></span>
                    </span>
                  </Link>
                ))]}
            </AutoRail>
            <Open href="/jobs/abroad"><T vars={{ n: a.open.length }}>{"All jobs abroad & countries ({n} open jobs)"}</T></Open>
          </>) },
          { id: "ab-live", label: "Live", icon: "home", content: (<>
            <AutoRail label="Live abroad">
              {relocate.map((c) => (
                <Link key={c.code} href={`/relocate#${c.code}`} className="kc-slide">
                  <Photo name={photoOf(c.code)} />
                  <span className="kc-slide-in">
                    <span className="kc-tag"><span className={`fi fi-${c.code} rounded-[2px]`} /> <T>{"Live & relocate"}</T></span>
                    <span className="kc-slide-t"><T>{c.country}</T></span>
                    <span className="kc-list">{c.benefits.slice(0, 2).map((b) => <span key={b}><Icon name="check" size={13} /><T>{b}</T></span>)}</span>
                  </span>
                </Link>
              ))}
            </AutoRail>
            <Open href="/relocate"><T vars={{ n: relocateDocs.length }}>{"All countries & the {n} documents you need"}</T></Open>
          </>) },
          { id: "ab-study", label: "Study", icon: "study", content: (<>
            <AutoRail label="Scholarships">
              {scholarships.map((s) => (
                <a key={s.id} href={s.url} target="_blank" rel="noopener" className="kc-sch">
                  <span className="flex items-center justify-between gap-2"><span className="kc-tag kc-tag-light"><span className={`fi fi-${s.code} rounded-[2px]`} /> <T>{s.country}</T></span><span className="kc-cover" data-full={s.cover === "Full" || undefined}><T>{s.cover}</T></span></span>
                  <span className="kc-sch-t">{s.name}</span>
                  <span className="kc-sch-l"><T>{s.level}</T></span>
                  <span className="kc-sch-n"><T>{s.note}</T></span>
                  <span className="kc-sch-go"><T>{"Official site"}</T><Icon name="arrow" size={14} className="-rotate-45" /></span>
                </a>
              ))}
            </AutoRail>
            <Open href="/scholarships"><T vars={{ n: scholarships.length }}>{"All {n} scholarships & study offers"}</T></Open>
          </>) },
        ]} />
      </KCard>

      {/* 3 · Documents */}
      <KCard id="documents" eyebrow="Documents" title="Visa, passport, CV and every paper." intro="One place for the papers a move needs — with a CV builder and a free cover letter, ready to download.">
        <Shelf label="Documents" panels={docServices.map((d) => ({
          id: `doc-${d.id}`, label: ({ visa: "Visa", passport: "Passport", cv: "CV", cover: "Cover letter", police: "Police clearance", translate: "Translations" } as Record<string, string>)[d.id] ?? d.title, icon: d.icon, content: (
            <div className="kc-doc">
              <div className="kc-doc-photo"><Photo name={{ visa: "px-passport", passport: "passport-africa", cv: "px-cv", cover: "px-desk", police: "px-office", translate: "px-team" }[d.id] ?? "px-passport"} /></div>
              <div className="kc-doc-in">
                <span className="kc-tag">{d.free ? <T>{"Free"}</T> : d.id === "cv" ? <T>{"Free + premium"}</T> : <T>{"With an advisor"}</T>}</span>
                <h3 className="kc-doc-t"><T>{d.title}</T></h3>
                <p className="kc-doc-p"><T>{d.text}</T></p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link href={`/documents#${d.id}`} className="kc-open-btn kc-open-btn-sm"><T>{d.id === "cv" ? "Build my CV" : d.id === "cover" ? "Write my letter" : "Open"}</T><Icon name="arrow" size={14} /></Link>
                  {d.links?.filter((l) => l.url.startsWith("http")).map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener" className="kc-ghost"><T>{l.label}</T><Icon name="arrow" size={13} className="-rotate-45" /></a>)}
                </div>
              </div>
            </div>
          ),
        }))} />
        <Open href="/documents"><T>{"All document services"}</T></Open>
      </KCard>

      {/* 4 · More services */}
      <KCard id="more-services" eyebrow="More from KIMO" title="Flights, hotels and Rwanda trips." intro="Flights, stays, Rwanda trips and study or work here at home — planned with you and priced in writing.">
        <Shelf label="More services" panels={[
          { id: "sv-flights", label: "Flights", icon: "plane", content: <Svc photo="airport" title="Flights" text="Best-fare tickets — one-way, return or multi-city, for one person or a whole group. An advisor sends real fares, usually the same working day." href="/travel#flights" cta="Ask for fares" /> },
          { id: "sv-stays", label: "Hotels & stays", icon: "hotel", content: <Svc photo="hotel-room" title="Hotels & stays" text="Hotels, apartments and student housing near where you need to be." href="/travel#stays" cta="Find a stay" /> },
          { id: "sv-rwanda", label: "Rwanda trips", icon: "leaf", content: <Svc photo="gorilla-rwanda" title="Rwanda trips & safaris" text="Gorillas, Akagera, Nyungwe and Lake Kivu — for visitors and returning families." href="/tours" cta="See trips" /> },
          { id: "sv-home", label: "Study & work in Rwanda", icon: "map", content: <Svc photo="px-kigali" title="Study & work in Rwanda" text="Coming to Rwanda? Universities, internships and jobs here, with the right permit." href="/study#rwanda" cta="Explore Rwanda" /> },
          { id: "sv-plan", label: "Plan in a minute", icon: "spark", content: <Svc photo="px-team" title="Not sure where to start?" text="Answer four short questions and an advisor replies with a clear plan and a written price." href="/plan" cta="Plan my journey" /> },
        ]} />
      </KCard>
    </div>
  );
}

function Svc({ photo, title, text, href, cta }: { photo: string; title: string; text: string; href: string; cta: string }) {
  return (
    <div className="kc-doc">
      <div className="kc-doc-photo"><Photo name={photo} /></div>
      <div className="kc-doc-in">
        <span className="kc-tag"><T>{"Written price first"}</T></span>
        <h3 className="kc-doc-t"><T>{title}</T></h3>
        <p className="kc-doc-p"><T>{text}</T></p>
        <div className="mt-5"><Link href={href} className="kc-open-btn kc-open-btn-sm"><T>{cta}</T><Icon name="arrow" size={14} /></Link></div>
      </div>
    </div>
  );
}
