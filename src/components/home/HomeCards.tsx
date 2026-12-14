"use client";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { loadGsap } from "@/lib/gsap";
import { Link, T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { Shelf } from "@/components/Shelf";
import { AutoRail } from "./AutoRail";
import { JobCard } from "@/components/jobs/JobCard";
import { sortJobs, useJobs, useNow } from "@/lib/jobs";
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

function Photo({ name, alt = "" }: { name: string; alt?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- licensed photos, see content/photos.ts
  return <img src={`/photos/${name}-800.webp`} srcSet={`/photos/${name}-800.webp 800w, /photos/${name}-1600.webp 1600w`} sizes="(min-width: 1024px) 33vw, 85vw" alt={alt} loading="lazy" decoding="async" />;
}

export function HomeCards({ after, magic1, magic2 }: { after?: ReactNode; magic1?: ReactNode; magic2?: ReactNode }) {
  const tx = useT();
  const now = useNow();
  // 9 Dec 2026 (the boss): the first card stays alone, with the same look as the trips card.
  // The switch bar and the small jobs card below it are removed.
  const ab = useJobs("abroad");
  const a = useMemo(() => sortJobs(ab.jobs ?? [], now), [ab.jobs, now]);
  const workCountries = destinations.filter((d) => d.for.includes("work"));
  const firstRef = useRef<HTMLElement>(null);

  // Plain GSAP move for the first card title, eyebrow and feature rows.
  // A plain observer, not ScrollTrigger, and GSAP in its own file: the first card is
  // right under the hero, so it must not wait for an animation library.
  useEffect(() => {
    const root = firstRef.current;
    if (!root) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { root.classList.add("magic-done"); return; }
    let ctx: { revert: () => void } | undefined;
    let dead = false;
    let guard = 0;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      // If the library cannot come, the card title must still show.
      guard = window.setTimeout(() => root.classList.add("magic-done"), 2500);
      loadGsap().then(({ gsap }) => {
        if (dead) return;
        window.clearTimeout(guard);
        ctx = gsap.context(() => {
          const tl = gsap.timeline();
          tl.fromTo(".kcf-eyebrow", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .45, ease: "power3.out" })
            .fromTo(".kcf-title .magic-word", { opacity: 0, y: ".5em" },
              { opacity: 1, y: 0, duration: .6, stagger: .06, ease: "back.out(1.35)" }, "-=.15")
            .fromTo(".kcf-intro", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .5, ease: "power3.out" }, "-=.4")
            .fromTo(".kcf-feats li", { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: .4, stagger: .08, ease: "power3.out", clearProps: "transform,opacity" }, "-=.3")
            .fromTo(".kcf-actions", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .5, ease: "power3.out", clearProps: "transform,opacity" }, "-=.25")
            .add(() => root.classList.add("magic-done"));
        }, root);
      });
    }, { rootMargin: "0px 0px -25% 0px" });
    io.observe(root);
    return () => { dead = true; window.clearTimeout(guard); io.disconnect(); ctx?.revert(); };
  }, []);

  return (
    <div className="lv kc-wrap">
      {/* 0 · brand strip between the hero search card and the first jobs card */}
      {magic1}

      {/* 1 · Jobs in Rwanda — the reference split card, first on the page (9 Dec 2026, the boss) */}
      <section id="jobs-rwanda" ref={firstRef} className="kc reveal">
        <div className="kc-panel kc-panel-feat">
          <div className="kcf-split">
            <div className="kcf-body">
              <p className="kcf-eyebrow"><T>{"Jobs \u00b7 Gigs \u00b7 in Rwanda"}</T></p>
              <h2 className="kcf-title kcf-title-anim" aria-label={tx("Open jobs available in Rwanda.")}><span aria-hidden="true">{["Open", "jobs", "available", "in", "Rwanda."].map((w, i) => <span key={i} className={`magic-word${i === 4 ? " magic-word-hl" : ""}`}>{w}{i < 4 ? "\u00a0" : ""}</span>)}</span></h2>
              <p className="kcf-intro"><T>{"Jobs and short gigs across Kigali and Rwanda \u2014 every one is checked by our team before it is posted. Open first, with the time left to apply, pay and conditions in writing."}</T></p>
              <ul className="kcf-feats">
                <li><Icon name="check" size={14} strokeWidth={2.6} /><T>{"Checked by our team before posting"}</T></li>
                <li><Icon name="check" size={14} strokeWidth={2.6} /><T>{"Time left, pay and conditions shown"}</T></li>
                <li><Icon name="check" size={14} strokeWidth={2.6} /><T>{"Apply in your account, step by step"}</T></li>
                <li><Icon name="check" size={14} strokeWidth={2.6} /><T>{"Closed jobs stay listed, so you see the record"}</T></li>
                <li><Icon name="shield" size={14} strokeWidth={2.6} /><T>{"Never pay to reserve a job — we check every offer"}</T></li>
              </ul>
              <div className="kcf-actions">
                <Link href="/jobs" className="kcf-btn kcf-btn-main"><T>{"See every job"}</T><Icon name="arrow" size={16} /></Link>
                <Link href="/plan?for=work" className="kcf-btn kcf-btn-ghost"><T>{"Tell me when one fits"}</T></Link>
              </div>
            </div>
            <div className="kcf-photo">
              {/* eslint-disable-next-line @next/next/no-img-element -- licensed photos, see content/photos.ts */}
              <img src="/photos/px-kigali-800.webp" srcSet="/photos/px-kigali-800.webp 800w, /photos/px-kigali-1600.webp 1600w" sizes="(min-width: 900px) 46vw, 100vw" alt="" loading="lazy" decoding="async" />
              <span className="kcf-flag"><span className="fi fi-rw" /></span>
            </div>
          </div>
        </div>
      </section>

      {after}

      {magic2}

      {/* 3 · Abroad: work / live / study */}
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
