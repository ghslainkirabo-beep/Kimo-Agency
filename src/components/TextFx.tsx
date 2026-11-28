"use client";
import { T, useT } from "@/i18n/client";
import { useEffect, useState } from "react";

/** Strike & swap: a scam line is crossed out, then turns over into the honest truth. */
const pairs: [string, string][] = [
  ["Pay to reserve a job", "Real offers never ask you to pay first"],
  ["Decide today or lose the place", "Real offers give you time to check"],
  ["Send your passport by WhatsApp", "Real agencies see your documents in person"],
];
export function StrikeSwap() {
  const [i, setI] = useState(0);
  const [still, setStill] = useState(false);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setStill(true); return; }
    const t = setInterval(() => setI((n) => (n + 1) % pairs.length), 4200);
    return () => clearInterval(t);
  }, []);
  if (still) return (
    <ul className="space-y-3">{pairs.map(([bad, good]) => (
      <li key={bad} className="text-lg"><s className="text-ink-3"><T>{bad}</T></s> → <span className="font-semibold text-teal-ink"><T>{good}</T></span></li>
    ))}</ul>
  );
  const [bad, good] = pairs[i];
  return (
    <div key={i} className="strike-swap" aria-live="polite">
      <p className="strike-bad"><span className="relative"><T>{bad}</T><span aria-hidden className="strike-line" /></span></p>
      <p className="strike-good"><span aria-hidden className="mr-2 inline-grid size-7 place-items-center rounded-full bg-[var(--teal)] align-middle text-sm text-white">✓</span><T>{good}</T></p>
    </div>
  );
}

/** Typewriter hint inside search: shows what people can type, in their own language. */
const hints = ["Canada", "visa", "gorilla", "Germany", "flight", "France", "work permit", "Akagera"];
export function TypeHint({ active }: { active: boolean }) {
  const tx = useT();
  const [text, setText] = useState("");
  useEffect(() => {
    if (!active || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let w = 0, c = 0, del = false, t = 0;
    const step = () => {
      const word = tx(hints[w]);
      if (!del) { c++; setText(word.slice(0, c)); if (c >= word.length) { del = true; t = window.setTimeout(step, 1400); return; } }
      else { c--; setText(word.slice(0, c)); if (c <= 0) { del = false; w = (w + 1) % hints.length; } }
      t = window.setTimeout(step, del ? 40 : 85);
    };
    t = window.setTimeout(step, 500);
    return () => clearTimeout(t);
  }, [active, tx]);
  if (!active) return null;
  return <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 flex items-center text-[17px] text-ink-3"><T>{"Try:"}</T>&nbsp;<span className="text-ink-2">{text}</span><span className="type-caret" /></span>;
}

/** Split reveal: the title opens from the middle like a curtain. */
export function SplitTitle({ text }: { text: string }) {
  const tx = useT();
  const s = tx(text);
  return (
    <span className="split-title">
      <span className="sr-only">{s}</span>
      <span aria-hidden className="split-top">{s}</span>
      <span aria-hidden className="split-bot">{s}</span>
      <span aria-hidden className="split-real">{s}</span>
    </span>
  );
}
