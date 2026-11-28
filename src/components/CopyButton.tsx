"use client";
import { useT } from "@/i18n/client";
import { haptic } from "@/lib/haptics";
import { island } from "./Island";
import { useState } from "react";

/** Copy a reference, phone number or email with one tap. */
export function CopyButton({ text, label = "Copy", className = "" }: { text: string; label?: string; className?: string }) {
  const tx = useT();
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); } catch {
      const t = document.createElement("textarea"); t.value = text; document.body.append(t); t.select(); document.execCommand("copy"); t.remove();
    }
    haptic("tick"); island("Copied"); setDone(true); setTimeout(() => setDone(false), 1600);
  };
  return (
    <button type="button" onClick={copy} aria-label={`${tx(label)}: ${text}`}
      className={`inline-grid size-9 shrink-0 place-items-center rounded-full text-ink-3 transition hover:bg-bg-2 hover:text-ink active:scale-90 ${className}`}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {done ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <><rect x="9" y="9" width="11" height="11" rx="2.5" /><path d="M5 15V6a2 2 0 0 1 2-2h8" /></>}
      </svg>
    </button>
  );
}
