import { Link, T } from "@/i18n/client";
import { company } from "@/content/site";
import { BadgeLogo } from "./Logo";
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
    <footer className="imigongo-light mt-24 border-t border-line bg-bg-2 pb-28 pt-16 lg:pb-12">
      <div className="mx-auto max-w-6xl px-5">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_2fr]">
          <div className="space-y-5">
            <BadgeLogo size={112} />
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
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {cols.map((c) => (
              <div key={c.title}>
                <p className="mb-3 text-sm font-semibold"><T>{c.title}</T></p>
                <ul className="space-y-2">
                  {c.links.map(([l, h]) => (
                    <li key={h}><Link href={h} className="inline-block py-1 text-[15px] text-ink-2 transition hover:text-ink"><T>{l}</T></Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-14 flex flex-col gap-3 border-t border-line pt-6 text-sm text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <p><T>{"© 2026 KIMO Travel Agency · Remera, Kigali, Rwanda"}</T></p>
          {company.licence ? <p>Recruitment licence (MIFOTRA): {company.licence}</p> : <p><T>{"Every offer checked by two advisors before you see it."}</T></p>}
        </div>
      </div>
    </footer>
  );
}
