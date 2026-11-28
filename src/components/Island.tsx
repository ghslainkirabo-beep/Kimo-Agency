"use client";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/i18n/client";

type Msg = { text: string; tone?: "ok" | "info"; undo?: () => void };
/** Show a "Dynamic Island" pill from anywhere: island("Saved to your Dream Board"). */
export const island = (text: string, tone: Msg["tone"] = "ok", undo?: () => void) => window.dispatchEvent(new CustomEvent<Msg>("kimo-island", { detail: { text, tone, undo } }));

/** The island: a dot drops from the top, opens into a pill with the message, then folds away. */
export function Island() {
  const tx = useT();
  const [msg, setMsg] = useState<Msg | null>(null);
  const [n, setN] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    const on = (e: Event) => {
      setMsg((e as CustomEvent<Msg>).detail);
      setN((x) => x + 1);
      clearTimeout(timer.current);
      const m = (e as CustomEvent<Msg>).detail;
      timer.current = setTimeout(() => setMsg(null), m.undo ? 5600 : 2600);
    };
    window.addEventListener("kimo-island", on);
    return () => window.removeEventListener("kimo-island", on);
  }, []);
  if (!msg) return null;
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-3 z-[90] flex justify-center">
      <div key={n} style={msg.undo ? ({ "--out": "5.1s" } as React.CSSProperties) : undefined} className="island pointer-events-auto flex items-center gap-2.5 overflow-hidden whitespace-nowrap rounded-full bg-[#0b0b0c] px-4 py-2.5 text-sm font-medium text-white shadow-[0_12px_32px_-8px_rgba(0,0,0,.45)]">
        <span className={`island-dot grid size-6 shrink-0 place-items-center rounded-full ${msg.tone === "info" ? "bg-[var(--link)]" : "bg-[var(--gold)]"}`}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path className="island-tick" d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        </span>
        <span className="island-text">{tx(msg.text)}</span>
        {msg.undo && <button type="button" onClick={() => { msg.undo?.(); setMsg(null); }} className="island-text -my-1 ml-1 rounded-full bg-white/15 px-3 py-1 font-semibold text-[var(--gold)] active:scale-95">{tx("Undo")}</button>}
      </div>
    </div>
  );
}
