"use client";
import { useMemo, useState, type ReactNode } from "react";
import { Link, T, useT } from "@/i18n/client";
import { destinations, destRegion, destSlug, regions, type Purpose } from "@/content/site";
import { haptic } from "@/lib/haptics";
import { Icon } from "./Icon";

/**
 * Journey Compass: three taps (goal, region, when) to a personal page of matching countries,
 * the usual steps for that goal and a plan form already filled in. No ranking claims:
 * it shows the countries where KIMO helps with that goal, in our usual order.
 */
const goals: { id: Purpose | "rwanda"; icon: string; label: string; hint: string }[] = [
  { id: "study", icon: "study", label: "Study abroad", hint: "University, college or a language course" },
  { id: "work", icon: "work", label: "Work abroad", hint: "A real job offer and the work permit" },
  { id: "visit", icon: "visa", label: "Visit", hint: "Tourism, family or business, with the visa" },
  { id: "live", icon: "home", label: "Move for good", hint: "Residency, housing and schools" },
  { id: "rwanda", icon: "leaf", label: "Explore Rwanda", hint: "Gorillas, Akagera, Nyungwe, Lake Kivu" },
];
const whens = [
  { id: "3", label: "Within 3 months" },
  { id: "6", label: "In 3–6 months" },
  { id: "12", label: "In 6–12 months" },
  { id: "", label: "Not sure yet" },
];
const steps: Record<Purpose, string[]> = {
  study: ["Choose a course and school that fit your grades and budget", "Apply and get the admission letter", "Show you can pay tuition and living costs", "Apply for the student visa", "Book the flight and your first housing"],
  work: ["Check the offer and the employer are real", "Sign the contract; the employer starts the work permit", "Gather diplomas, police clearance and medical", "Apply for the work visa", "Plan arrival: housing and first weeks"],
  visit: ["Check if your passport needs a visa", "Gather documents: bank statements, booking, invitation", "Book the embassy appointment", "Wait for the decision, then book the flight"],
  travel: ["Pick dates and the route", "Compare fares with the full price shown", "Book stays near what you came for"],
  live: ["Choose the residency route that fits you", "Prepare documents for every family member", "Find housing and schools", "Plan the move and the first months"],
};
const monthAhead = (m: string) => {
  if (!m) return "";
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + Number(m));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

function Choice({ on, onClick, children }: { on?: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" data-haptic="tick" onClick={onClick} className={`compass-choice ${on ? "is-on" : ""}`}>{children}</button>;
}

export function Compass() {
  const tx = useT();
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<Purpose | "rwanda" | "">("");
  const [region, setRegion] = useState("");
  const [when, setWhen] = useState<string | null>(null);

  const pick = (fn: () => void, next: number) => { fn(); haptic("tick"); setStep(next); };
  const matches = useMemo(() => goal && goal !== "rwanda"
    ? destinations.filter((d) => d.for.includes(goal) && (!region || destRegion[d.code] === region)) : [], [goal, region]);
  const regionList = regions.filter((r) => goal && goal !== "rwanda" && destinations.some((d) => d.for.includes(goal) && destRegion[d.code] === r.name));
  const done = goal === "rwanda" ? step >= 1 : step >= 3;
  const planHref = (code?: string) => `/plan?for=${goal}${code ? `&to=${code}` : ""}${when ? `&when=${monthAhead(when)}` : ""}`;

  return (
    <div className="compass card overflow-hidden p-5 sm:p-8">
      {/* progress */}
      <div className="mb-6 flex items-center gap-2" aria-hidden>
        {[0, 1, 2].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i <= Math.min(step, 2) || done ? "bg-[var(--primary)]" : "bg-[var(--line)]"}`} />)}
      </div>

      {!done && step === 0 && (
        <div key="s0" className="compass-step">
          <p className="eyebrow"><T>{"Step 1 of 3"}</T></p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl"><T>{"What do you want to do?"}</T></h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {goals.map((g) => (
              <Choice key={g.id} on={goal === g.id} onClick={() => pick(() => { setGoal(g.id); setRegion(""); }, 1)}>
                <span className="clay-tile grid size-11 place-items-center rounded-2xl text-teal-ink"><Icon name={g.icon} size={22} /></span>
                <span className="text-left"><span className="block font-semibold"><T>{g.label}</T></span><span className="block text-sm text-ink-3"><T>{g.hint}</T></span></span>
              </Choice>
            ))}
          </div>
        </div>
      )}

      {!done && step === 1 && (
        <div key="s1" className="compass-step">
          <p className="eyebrow"><T>{"Step 2 of 3"}</T></p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl"><T>{"Any region in mind?"}</T></h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Choice on={region === ""} onClick={() => pick(() => setRegion(""), 2)}><span className="clay-tile grid size-11 place-items-center rounded-2xl text-teal-ink"><Icon name="globe" size={22} /></span><span className="text-left font-semibold"><T>{"Anywhere — show me all"}</T></span></Choice>
            {regionList.map((r) => (
              <Choice key={r.name} on={region === r.name} onClick={() => pick(() => setRegion(r.name), 2)}>
                <span className="text-left"><span className="block font-semibold"><T>{r.name}</T></span><span className="block text-sm text-ink-3"><T>{r.cities}</T></span></span>
              </Choice>
            ))}
          </div>
          <button type="button" className="mt-5 text-sm font-semibold text-ink-3 hover:text-ink" onClick={() => setStep(0)}>← <T>{"Back"}</T></button>
        </div>
      )}

      {!done && step === 2 && (
        <div key="s2" className="compass-step">
          <p className="eyebrow"><T>{"Step 3 of 3"}</T></p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl"><T>{"When would you like to go?"}</T></h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {whens.map((w) => <Choice key={w.label} on={when === w.id} onClick={() => pick(() => setWhen(w.id), 3)}><span className="font-semibold"><T>{w.label}</T></span></Choice>)}
          </div>
          <button type="button" className="mt-5 text-sm font-semibold text-ink-3 hover:text-ink" onClick={() => setStep(1)}>← <T>{"Back"}</T></button>
        </div>
      )}

      {done && goal === "rwanda" && (
        <div key="rw" className="compass-step">
          <p className="eyebrow"><T>{"Your compass"}</T></p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl"><T>{"Rwanda, properly."}</T></h2>
          <p className="mt-3 max-w-xl text-ink-2"><T>{"See the trips we arrange — permits, transport and lodges — each with an estimated price and a written quote before you pay."}</T></p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/tours" className="btn btn-primary"><T>{"See Rwanda trips"}</T> <Icon name="arrow" size={18} /></Link>
            <button type="button" className="btn btn-ghost" onClick={() => { setStep(0); setGoal(""); }}><T>{"Start again"}</T></button>
          </div>
        </div>
      )}

      {done && goal && goal !== "rwanda" && (
        <div key="res" className="compass-step">
          <p className="eyebrow"><T>{"Your compass"}</T></p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{tx(goals.find((g) => g.id === goal)?.label ?? "")}{region ? ` · ${tx(region)}` : ""}</h2>
          <p className="mt-2 text-ink-2">{tx("{n} countries where we help with this.", { n: matches.length })}</p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {matches.map((d) => (
              <Link key={d.code} href={`/destinations/${destSlug(d.country)}`} className="compass-country">
                <span className={`fi fi-${d.code} !h-7 !w-10 rounded-md shadow-sm`} />
                <span className="mt-3 block font-semibold leading-tight"><T>{d.country}</T></span>
                <span className="block text-sm text-ink-3"><T>{d.city}</T> · {d.currency}</span>
              </Link>
            ))}
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <p className="font-semibold"><T>{"The usual steps"}</T></p>
              <ol className="mt-3 space-y-2">
                {steps[goal].map((s, i) => (
                  <li key={s} className="flex gap-3 text-ink-2"><span className="tnum grid size-6 shrink-0 place-items-center rounded-full bg-[var(--primary)] text-xs font-semibold text-white">{i + 1}</span><T>{s}</T></li>
                ))}
              </ol>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href={planHref(matches.length === 1 ? matches[0].code : undefined)} className="btn btn-primary"><T>{"Start my plan"}</T> <Icon name="arrow" size={18} /></Link>
              {matches.length > 1 && <Link href={`/destinations/compare?c=${matches.slice(0, 3).map((d) => d.code).join(",")}`} className="btn btn-ghost"><T>{"Compare countries"}</T></Link>}
              <button type="button" className="btn btn-ghost" onClick={() => { setStep(0); setGoal(""); setRegion(""); setWhen(null); }}><T>{"Start again"}</T></button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
