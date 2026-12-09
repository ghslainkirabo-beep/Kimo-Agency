import { languages } from "@/i18n/meta";
import type { Locale } from "@/i18n/config";
import { faqPage, ldJson } from "@/lib/schema";
import type { Metadata } from "next";
import { Link, T } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { Faq, Section } from "@/components/ui";
import { Reviews } from "@/components/Reviews";
import { Team } from "@/components/Team";
import { Shelf } from "@/components/Shelf";
import { FeaturedSlider } from "@/components/FeaturedSlider";
import { HeroSearch } from "@/components/home/HeroSearch";
import { HomeCards } from "@/components/home/HomeCards";
import { company } from "@/content/site";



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
            <div className="lv-in mb-5 text-[17px] font-semibold text-[#8DBBDD]">
              <T>{"KIMO SAFARIS · Remera, Kigali"}</T>
            </div>
            <h1 className="lv-in max-w-3xl font-display text-[2.85rem] font-bold leading-[1.02] tracking-[-0.045em] sm:text-6xl lg:text-[5.25rem]" style={{ animationDelay: ".08s" }}>
              <T>{"Work, study and live abroad."}</T> <span className="text-[var(--lv-sun)]"><T>{"Or right here in Rwanda."}</T></span>
            </h1>
            <p className="lv-in mt-6 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg" style={{ animationDelay: ".16s" }}>
              <T>{"We are a travel and placement agency in Kigali. We check every job and school offer, fill in the forms with you, and give you the price in writing before you pay anything."}</T>
            </p>
          </div>
          <div className="lv-in" style={{ animationDelay: ".24s" }}><HeroSearch /></div>
          <div className="lv-in mt-8 flex flex-wrap gap-x-8 gap-y-3 text-xs text-white/65 sm:text-sm" style={{ animationDelay: ".32s" }}>
            {company.address && <span className="inline-flex items-center gap-2"><Icon name="pin" size={16} className="text-[var(--lv-sun)]" /><T>{company.address}</T></span>}
            {company.phone && <a href={`tel:${company.phone}`} className="inline-flex items-center gap-2"><Icon name="phone" size={16} className="text-[var(--lv-sun)]" />{company.phone}</a>}
            {company.hours && <span className="inline-flex items-center gap-2"><Icon name="clock" size={16} className="text-[var(--lv-sun)]" /><T>{company.hours}</T></span>}
            <span className="inline-flex items-center gap-2"><Icon name="doc" size={16} className="text-[var(--lv-sun)]" /><T>{"A written price before you pay"}</T></span>
          </div>
        </div>
      </section>

      {/* the boss (9 Dec 2026): jobs in Rwanda comes first, right under the hero photo;
          the auto-sliding featured card follows it, then the other three tabbed cards. */}
      <HomeCards after={<div className="lv pt-2 sm:pt-4"><FeaturedSlider /></div>} />

      <section className="lv py-16 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-20 lg:px-8">
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/photos/lv-scholars-1600.webp" srcSet="/photos/lv-scholars-800.webp 800w, /photos/lv-scholars-1600.webp 1600w" sizes="(min-width: 1024px) 50vw, 100vw" alt="" loading="lazy" className="aspect-[4/4.5] w-full rounded-3xl object-cover sm:aspect-[5/4] lg:aspect-[4/4.5]" />
            <div className="absolute bottom-5 left-5 right-5 rounded-2xl bg-[var(--lv-bg-95)] p-5 shadow-lg backdrop-blur sm:bottom-7 sm:left-7 sm:right-auto sm:max-w-xs">
              <p className="font-display text-xl font-bold"><T>{"Leaving Rwanda, or coming home"}</T></p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--lv-muted)]"><T>{"Students, workers and families, both ways. Same office, same people."}</T></p>
            </div>
          </div>
          <div>
            <p className="lv-eyebrow"><T>{"Why people come to us"}</T></p>
            <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight sm:text-5xl"><T>{"Real people who check every step."}</T></h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--lv-muted)]"><T>{"You talk to the same advisor from the first question to the day you land. We confirm the employer or school ourselves, and we never ask you to pay to reserve a job."}</T></p>
            <ul className="mt-8 space-y-4">
              {["Clear visa, funding, and timeline details upfront", "Side-by-side comparisons before you commit", "Dedicated guidance from application to arrival", "Every job and school offer checked — and a free Scam shield"].map((c) => (
                <li key={c} className="flex items-start gap-3 text-sm font-medium sm:text-base">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--lv-primary-10)] text-[var(--lv-primary)]"><Icon name="check" size={12} strokeWidth={2.6} /></span><T>{c}</T>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/contact" className="lv-btn px-6"><T>{"Talk to an advisor"}</T><Icon name="arrow" size={16} className="-rotate-45" /></Link>
              <Link href="/safety" className="lv-btn-outline"><Icon name="shield" size={15} /><T>{"Check an offer"}</T></Link>
            </div>
          </div>
        </div>
      </section>

      <section className="lv bg-[var(--lv-dark)] py-16 text-[var(--lv-on-dark)] sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="lv-eyebrow text-[var(--lv-sun)]"><T>{"Four steps"}</T></p>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-5xl"><T>{"How it works."}</T></h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-white/60"><T>{"You can see each step in your account: what is done, what is next and who is working on it."}</T></p>
          </div>
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: "chat", t: "Tell us your plan", d: "Four short questions, or a WhatsApp message. Takes two minutes." },
              { icon: "doc", t: "Get a written price", d: "An advisor checks your case and sends the steps, the documents and the full price." },
              { icon: "shield", t: "We do the paperwork", d: "Forms, appointments and checks with the employer or school, together with you." },
              { icon: "plane", t: "You travel", d: "Ticket, arrival and the first days, with your advisor still a message away." },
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
            <p className="lv-eyebrow text-[var(--lv-sun)]"><T>{"Start today"}</T></p>
            <h2 className="mt-5 font-display text-4xl font-bold leading-tight tracking-tight sm:text-6xl"><T>{"Tell us where you want to go."}</T></h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75"><T>{"An advisor replies within one working day with a plan and a written price. No payment until you agree."}</T></p>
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
