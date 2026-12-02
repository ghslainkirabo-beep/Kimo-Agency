import { Link, T } from "@/i18n/client";
import { company } from "@/content/site";
import { Logo } from "./Logo";
import { Icon } from "./Icon";
import { Socials } from "./Socials";
import { ThemeToggle } from "./ThemeToggle";
import { HapticsToggle } from "./HapticsRoot";
import { LangSwitch } from "./LangSwitch";
import { CurrencySwitch } from "./Money";

const cols = [
  { title: "Go abroad", links: [["Study abroad", "/study"], ["Work abroad", "/work"], ["Visas", "/visas"], ["Live abroad", "/plan?for=live"]] },
  { title: "Travel", links: [["Flights", "/travel#flights"], ["Hotels & stays", "/travel#stays"], ["Tours & safaris", "/tours"], ["Insurance & transfers", "/travel#extras"]] },
  { title: "Rwanda", links: [["Study in Rwanda", "/study#rwanda"], ["Work in Rwanda", "/work#rwanda"], ["Visit Rwanda", "/travel#rwanda"]] },
  { title: "Trust", links: [["Visa finder", "/visas#finder"], ["Real offer or scam?", "/safety"], ["My Dream Board", "/saved"], ["Privacy", "/privacy"], ["Contact", "/contact"]] },
];

export function Footer() {
  return (
    <footer className="imigongo-light mt-16 border-t border-line bg-bg-2 pb-28 pt-10 sm:mt-24 sm:pt-16 lg:pb-12">
      <div className="mx-auto max-w-6xl px-5">
        <div className="grid gap-8 sm:gap-12 lg:grid-cols-[1.2fr_2fr]">
          <div className="space-y-4 sm:space-y-5">
            <Logo badge />
            <p className="max-w-sm text-ink-2"><T>{company.tagline}</T></p>
            <ul className="space-y-2.5 text-[15px]">
              <li className="flex items-center gap-2.5"><Icon name="pin" className="text-teal-ink" />{company.address ?? "Kigali, Rwanda"}</li>
              {company.phone && <li className="flex items-center gap-2.5"><Icon name="phone" className="text-teal-ink" /><a href={`tel:${company.phone}`} className="inline-block py-1"><T>{company.phone}</T></a></li>}
              {company.emails.length ? company.emails.map((e) => (
                <li key={e} className="flex items-center gap-2.5"><Icon name="mail" className="text-teal-ink" /><a href={`mailto:${e}`} className="inline-block py-1 hover:underline"><T>{e}</T></a></li>
              )) : null}
              {company.hours && <li className="flex items-center gap-2.5"><Icon name="clock" className="text-teal-ink" /><T>{company.hours}</T></li>}
            </ul>
            <Socials labels />
            <div className="flex flex-wrap items-center gap-3">
              <LangSwitch />
              <CurrencySwitch />
            </div>
            <div className="flex flex-wrap items-center gap-5"><div className="flex items-center gap-2 text-sm text-ink-2"><ThemeToggle /> <T>{"Light / dark"}</T></div><HapticsToggle /></div>
          </div>
          {/* phones: the four link groups fold into one "All pages" row (2 Dec 2026, shorter scroll) */}
          <details className="foot-all sm:hidden">
            <summary className="flex h-12 cursor-pointer list-none items-center justify-between rounded-2xl bg-card px-4 font-semibold shadow-[var(--shadow)]"><T>{"All pages"}</T><Icon name="arrow" size={16} className="rotate-90" /></summary>
            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-5">
              {cols.map((c) => (
                <div key={c.title}>
                  <p className="mb-1.5 text-sm font-semibold"><T>{c.title}</T></p>
                  <ul>{c.links.map(([l, h]) => <li key={h}><Link href={h} className="inline-block py-1 text-[15px] text-ink-2"><T>{l}</T></Link></li>)}</ul>
                </div>
              ))}
            </div>
          </details>
          <div className="hidden grid-cols-2 gap-x-6 gap-y-5 sm:grid sm:grid-cols-4 sm:gap-8">
            {cols.map((c) => (
              <div key={c.title}>
                <p className="mb-1.5 text-sm font-semibold sm:mb-3"><T>{c.title}</T></p>
                <ul className="space-y-0 sm:space-y-2">
                  {c.links.map(([l, h]) => (
                    <li key={h}><Link href={h} className="inline-block py-1 text-[15px] text-ink-2 transition hover:text-ink"><T>{l}</T></Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-8 flex flex-col gap-3 border-t sm:mt-14 border-line pt-6 text-sm text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <p><T>{"© 2026 KIMO Travel Agency · Remera, Kigali, Rwanda"}</T></p>
          {company.licence ? <p>Recruitment licence (MIFOTRA): {company.licence}</p> : <p><T>{"Every offer checked by two advisors before you see it."}</T></p>}
        </div>
      </div>
    </footer>
  );
}
