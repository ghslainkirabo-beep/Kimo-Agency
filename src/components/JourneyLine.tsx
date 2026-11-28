import { T } from "@/i18n/client";
import { steps } from "@/content/site";

/** How it works — tracked like a parcel. */
export function JourneyLine() {
  return (
    <ol className="relative grid gap-4 md:grid-cols-5">
      <span aria-hidden className="reveal line absolute left-[23px] top-6 hidden h-[2px] w-[calc(100%-46px)] bg-gradient-to-r from-[var(--teal)] via-[var(--gold)] to-[var(--line)] md:block">
        <span className="line-plane absolute -top-[9px] left-0 text-[var(--gold)]"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" transform="rotate(90 12 12)" /></svg></span>
      </span>
      {steps.map((s, i) => (
        <li key={s.n} className="reveal relative flex gap-4 md:block" style={{ transitionDelay: `${i * 90}ms` }}>
          <span className={`relative z-10 grid size-12 shrink-0 place-items-center rounded-full border-4 border-bg text-sm font-bold tnum ${i === 0 ? "bg-teal text-white" : i === steps.length - 1 ? "bg-gold text-[var(--on-accent)]" : "bg-card text-ink shadow-[var(--shadow)]"}`}><T>{s.n}</T></span>
          <div className="md:mt-5">
            <h3 className="text-[17px] font-semibold tracking-tight"><T>{s.title}</T></h3>
            <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2"><T>{s.text}</T></p>
          </div>
        </li>
      ))}
    </ol>
  );
}
