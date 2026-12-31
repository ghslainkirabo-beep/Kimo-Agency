import { HeroSlides, type SlideSet } from "./HeroSlides";
import { Photo } from "./Photo";
import type { PhotoName } from "@/content/photos";
import { Link, T } from "@/i18n/client";
import { ViewTransition, type ReactNode } from "react";
import { faqs as allFaqs } from "@/content/site";
import { Icon } from "./Icon";
import { Words } from "./Words";
import { PageJump } from "./PageJump";
import { Clay3D, CLAY_ON } from "./clay/Clay3D";
import type { ClayKind } from "./clay/scene";

const clayFor: Record<string, ClayKind> = { study: "study", work: "work", visa: "visas", plane: "travel", leaf: "tours", shield: "safety", chat: "contact", spark: "plan", heart: "saved" };

export function Section({ id, eyebrow, title, intro, children, className = "", photo }: { id?: string; eyebrow?: string; title: ReactNode; intro?: ReactNode; children?: ReactNode; className?: string; photo?: PhotoName }) {
  return (
    <section id={id} className={`cv haze relative mx-auto max-w-6xl scroll-mt-28 px-5 pt-24 ${className}`}>
      {photo && (
        <div aria-hidden className="section-photo">
          {/* eslint-disable-next-line @next/next/no-img-element -- static WebP, decorative */}
          <img src={`/photos/${photo}-800.webp`} srcSet={`/photos/${photo}-800.webp 800w, /photos/${photo}-1600.webp 1600w`} sizes="100vw" alt="" loading="lazy" decoding="async" />
        </div>
      )}
      <div className="reveal max-w-2xl">
        {eyebrow && <p className="eyebrow"><T>{eyebrow}</T></p>}
        <h2 className="mt-3 text-balance text-3xl font-semibold tracking-[-0.03em] sm:text-5xl">{typeof title === "string" ? <Words text={title} /> : title}</h2>
        {intro && <p className="mt-4 text-pretty text-lg text-ink-2"><T>{intro}</T></p>}
      </div>
      {children && <div className="mt-10">{children}</div>}
    </section>
  );
}

export function PageHero({ eyebrow, title, intro, icon, clay, photo, children, slides }: { eyebrow: string; title: ReactNode; intro: ReactNode; icon: string; clay?: ClayKind; photo?: PhotoName; children?: ReactNode; slides?: SlideSet }) {
  if (slides) return (
    <div className="hx-hero">
      <HeroSlides set={slides} />
      <div className="mx-auto w-full max-w-7xl px-5 pb-14 pt-32">
        <p className="hx-eyebrow"><T>{eyebrow}</T></p>
        <h1 className="mt-3 max-w-3xl text-balance text-4xl font-bold tracking-[-0.04em] sm:text-6xl">{typeof title === "string" ? <Words text={title} now /> : title}</h1>
        <p className="mt-5 max-w-2xl text-pretty text-lg text-white/80"><T>{intro}</T></p>
        {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
      </div>
      <div className="mx-auto w-full max-w-7xl px-5 pb-4"><PageJump /></div>
    </div>
  );
  return (
    <div className="sky pb-6 pt-24 sm:pt-32">
      {photo && (
        <ViewTransition name={`photo-${photo}`} share="morph" default="none">
        <div aria-hidden className="hero-photo">
          {/* eslint-disable-next-line @next/next/no-img-element -- static WebP, decorative background */}
          <img src={`/photos/${photo}-800.webp`} srcSet={`/photos/${photo}-800.webp 800w, /photos/${photo}-1600.webp 1600w`} sizes="100vw" alt="" width={1600} height={1067} decoding="async" fetchPriority="low" />
        </div>
        </ViewTransition>
      )}
      {photo && <Photo name={photo} credit creditOnly creditAt="top-[84px] right-3 sm:top-[100px] lg:top-auto lg:bottom-3 lg:right-6 !bg-black/25 !text-[10px]" />}
      <div className="mx-auto grid max-w-6xl items-center px-5 lg:grid-cols-[1.15fr_.85fr] lg:gap-6">
        <Clay3D kind={clay ?? clayFor[icon] ?? "plan"} className={`bare -mx-5 h-56 sm:h-72 lg:order-2 lg:mx-0 lg:h-[420px] ${photo && CLAY_ON ? "hero-halo" : ""}`} />
        <div>
        <nav aria-label="Breadcrumb" className="crumbs mt-2 lg:mt-6"><Link href="/"><Icon name="home" size={14} /> <T>{"Home"}</T></Link><span aria-hidden>›</span><span aria-current="page"><T>{eyebrow}</T></span></nav>
        <p className="eyebrow mt-4"><T>{eyebrow}</T></p>
        <h1 className="mt-3 max-w-3xl text-balance text-4xl font-semibold tracking-[-0.035em] sm:text-6xl">{typeof title === "string" ? <Words text={title} now /> : title}</h1>
        <p className="mt-5 max-w-2xl text-pretty text-lg text-ink-2 sm:text-xl"><T>{intro}</T></p>
        {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
        </div>
      </div>
      <div className="mx-auto mt-6 max-w-6xl px-5"><PageJump /></div>
    </div>
  );
}

// Each service tile gets a photo of its subject (licensed, see content/photos.ts).
const photoFor: Record<string, PhotoName> = { study: "study-grads", work: "work-engineer", visa: "visa-passport", doc: "books", map: "study-library", plane: "airport", globe: "plane-wing", hotel: "hotel-room", home: "toronto", leaf: "safari-elephant", car: "nyungwe", umbrella: "lake-kivu", shield: "rwanda-hills", spark: "graduate", chat: "advisor", users: "online-woman" };

export function Feature({ icon, title, text, href, tone = "card", photo, badge, tags, morph = false }: { icon: string; title: string; text: ReactNode; href?: string; tone?: "card" | "night"; photo?: PhotoName; badge?: string; tags?: string[]; morph?: boolean }) {
  const pic = photo ?? photoFor[icon];
  const night = tone === "night";
  const inner = (
    <>
      {pic && (
        <span aria-hidden className="fc-bg fc-one">
          {/* eslint-disable-next-line @next/next/no-img-element -- one photo for the whole card: clear at the top, softened under the words */}
          {morph ? <ViewTransition name={`photo-${pic}`} share="morph" default="none"><img src={`/photos/${pic}-800.webp`} srcSet={`/photos/${pic}-800.webp 800w, /photos/${pic}-1600.webp 1600w`} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" alt="" width={800} height={533} loading="lazy" decoding="async" className="transition duration-700 group-hover:scale-[1.04]" /></ViewTransition> : <img src={`/photos/${pic}-800.webp`} srcSet={`/photos/${pic}-800.webp 800w, /photos/${pic}-1600.webp 1600w`} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" alt="" width={800} height={533} loading="lazy" decoding="async" className="transition duration-700 group-hover:scale-[1.04]" />}
        </span>
      )}
      {pic && <span className="relative block h-44 shrink-0">{badge && <span className="fc-badge"><T>{badge}</T></span>}</span>}
      <span className="flex flex-1 flex-col px-6 pb-6 pt-0">
        <span className={`fc-icon grid size-11 place-items-center rounded-2xl ${pic ? "-mt-[22px]" : "mt-6"} ${night ? "bg-white/10 text-[var(--gold)]" : "clay-tile text-teal-ink"}`}><Icon name={icon} size={22} /></span>
        <h3 className="mt-4 text-lg font-semibold tracking-tight"><T>{title}</T></h3>
        <span className={`mt-2 block text-[15px] leading-relaxed ${night ? "text-white/70" : "text-ink-2"}`}><T>{text}</T></span>
        {!!tags?.length && <span className={`mt-4 flex flex-wrap gap-1.5 ${night ? "fc-tags-night" : ""}`}>{tags.map((t) => <span key={t} className="fc-tag"><T>{t}</T></span>)}</span>}
      </span>
      {href && (
        <span className={`fc-foot ${night ? "is-night" : ""}`}>
          <span className="fc-note"><Icon name="shield" size={14} /> <T>{"Written price first"}</T></span>
          <span className="fc-go"><T>{"Open"}</T> <Icon name="arrow" size={15} className="transition group-hover:translate-x-0.5" /></span>
        </span>
      )}
    </>
  );
  const cls = `fcard reveal group flex h-full flex-col overflow-hidden transition duration-300 ${night ? "rounded-[var(--radius)] bg-night imigongo text-white shadow-[var(--shadow)]" : "card hover:-translate-y-1"}`;
  return href ? <Link href={href} className={cls}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

export function Checklist({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((t) => (
        <li key={t} className="flex gap-3 text-[15px] leading-relaxed">
          <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-[color-mix(in_oklch,var(--teal)_16%,transparent)] text-teal-ink"><Icon name="check" size={14} strokeWidth={2.4} /></span>
          <span><T>{t}</T></span>
        </li>
      ))}
    </ul>
  );
}

export function Faq({ items = allFaqs }: { items?: { q: string; a: string }[] }) {
  return (
    <div className="divide-y divide-line overflow-hidden rounded-[var(--radius)] border border-line bg-card">
      {items.map((f) => (
        <details key={f.q} className="group px-6 py-5">
          <summary className="flex items-center justify-between gap-6 text-[17px] font-semibold">
            <T>{f.q}</T>
            <span className="faq-plus grid size-8 shrink-0 place-items-center rounded-full bg-bg-2 text-xl font-light transition-transform duration-300">+</span>
          </summary>
          <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-ink-2"><T>{f.a}</T></p>
        </details>
      ))}
    </div>
  );
}

export function CtaBand({ title = "Ready when you are.", text = "Tell us where you want to go. An advisor replies with a clear plan and a written price.", photo = "rwanda-hills" }: { title?: string; text?: string; photo?: PhotoName }) {
  return (
    <section className="cv mx-auto max-w-6xl px-5 pt-24">
      <div className="reveal relative overflow-hidden rounded-[36px] bg-night imigongo px-6 py-10 text-white sm:py-14 dark:border dark:border-line sm:px-14">
        {/* eslint-disable-next-line @next/next/no-img-element -- static WebP, decorative */}
        <img aria-hidden src={`/photos/${photo}-800.webp`} srcSet={`/photos/${photo}-800.webp 800w, /photos/${photo}-1600.webp 1600w`} sizes="(min-width: 1152px) 1100px, 100vw" alt="" loading="lazy" decoding="async" className="cta-photo absolute inset-0 size-full object-cover" />
        <div aria-hidden className="absolute -right-24 -top-24 size-80 rounded-full bg-[var(--gold)] opacity-25 blur-3xl" />
        <div aria-hidden className="absolute -bottom-32 left-10 size-80 rounded-full bg-[var(--teal)] opacity-25 blur-3xl" />
        <div aria-hidden className="cta-ocean" />
        <div className="relative max-w-2xl">
          <h2 className="text-balance text-3xl font-semibold tracking-[-0.03em] sm:text-5xl"><T>{title}</T></h2>
          <p className="mt-4 text-lg text-white/75"><T>{text}</T></p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/plan" className="btn btn-gold"><T>{"Plan my journey"}</T> <Icon name="arrow" size={18} /></Link>
            <Link href="/contact" className="btn bg-white/12 text-white hover:bg-white/20"><T>{"Visit or call us"}</T></Link>
          </div>
        </div>
      </div>
    </section>
  );
}
