"use client";
import { haptic } from "@/lib/haptics";
import { T } from "@/i18n/client";
import { useState } from "react";
import { Icon } from "./Icon";

const qs = [
  { q: "Did they ask you to pay before you saw a signed contract or official admission letter?", red: true },
  { q: "Are they asking for money to 'reserve', 'hold' or 'process' a job?", red: true },
  { q: "Do they push you to decide today, or say the place will be lost?", red: true },
  { q: "Did the offer come only by WhatsApp or a personal number, with no company address you can visit?", red: true },
  { q: "Do they want your passport kept by them, or ask you to travel on a tourist visa to work?", red: true },
  { q: "Is the salary or scholarship far higher than normal for the job or country?", red: true },
  { q: "Can you check the employer or school on its official website and email them yourself?", red: false },
  { q: "Did you get the contract in a language you understand, with time to read it?", red: false },
];

/** One-minute check of any offer. Nothing is sent anywhere. */
export function ScamCheck() {
  const [a, setA] = useState<(boolean | null)[]>(qs.map(() => null));
  const answered = a.filter((x) => x !== null).length;
  const reds = qs.reduce((n, q, i) => n + (a[i] === null ? 0 : (q.red ? a[i] : !a[i]) ? 1 : 0), 0);
  const done = answered === qs.length;
  const verdict = !done ? null : reds === 0 ? "ok" : reds <= 1 ? "care" : "stop";

  return (
    <div className="card overflow-hidden">
      <ol className="divide-y divide-line">
        {qs.map((q, i) => (
          <li key={q.q} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <p className="text-[15px] leading-relaxed"><span className="tnum mr-2 font-semibold text-ink-3">{i + 1}.</span><T>{q.q}</T></p>
            <div className="flex shrink-0 gap-2">
              {[true, false].map((v) => {
                const on = a[i] === v; const bad = q.red ? v : !v;
                return (
                  <button key={String(v)} type="button" onClick={() => { const n = [...a]; n[i] = v; setA(n); haptic(bad ? "land" : "tick"); }}
                    aria-pressed={on}
                    className={`btn h-10 min-h-0 w-20 text-sm ${on ? (bad ? "bg-[#C2412D] text-white" : "bg-teal text-white") : "btn-ghost"}`}>
                    <T>{v ? "Yes" : "No"}</T>
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ol>
      <div className="border-t border-line bg-bg-2/70 p-5 sm:px-7" aria-live="polite">
        <div className="flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-[var(--teal)] transition-all duration-500" style={{ width: `${(answered / qs.length) * 100}%` }} /></div>
          <span className="tnum text-sm text-ink-3"><T vars={{ a: answered, n: qs.length }}>{"{a} of {n}"}</T></span>
        </div>
        {verdict && (
          <div className="mt-4 flex gap-4" style={{ animation: "pop .5s cubic-bezier(.3,1.5,.5,1) both" }}>
            <span className={`grid size-12 shrink-0 place-items-center rounded-full text-white ${verdict === "ok" ? "bg-teal" : verdict === "care" ? "bg-gold" : "bg-[#C2412D]"}`}>
              <Icon name={verdict === "ok" ? "check" : verdict === "care" ? "spark" : "x"} size={22} strokeWidth={2.4} />
            </span>
            <div>
              <p className="text-lg font-semibold">
                {verdict === "ok" ? "No warning signs found." : verdict === "care" ? "One warning sign. Check carefully before paying." : `${reds} warning signs. Do not pay. Talk to someone you trust first.`}
              </p>
              <p className="mt-1 text-[15px] text-ink-2">
                {verdict === "ok" ? "Still: never hand over your passport, and keep copies of everything you sign." : "Real employers and schools put everything in writing first. You can ask us to check the offer for free, or report it below so others are warned."}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
