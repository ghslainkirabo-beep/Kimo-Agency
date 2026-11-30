"use client";
import { useT } from "@/i18n/client";

/** A title that rises in word by word with a soft blur (inside a .reveal block, or on load with `now`). */
export function Words({ text, now = false }: { text: string; now?: boolean }) {
  const tx = useT();
  const words = tx(text).trim().split(/\s+/);
  return (
    <>
      <span className="sr-only">{tx(text)}</span>
      <span aria-hidden className={now ? "words-now" : "words"}>
        {words.map((w, i) => (
          <span key={i} className="w" style={{ ["--i" as string]: i }}>
            {/* The Destination Dot: a title's closing full stop lands in brand blue. */}
            {i === words.length - 1 && w.endsWith(".") && !w.endsWith("..") ? <>{w.slice(0, -1)}<span className="dot-end">.</span></> : w}
            {i < words.length - 1 ? " " : ""}
          </span>
        ))}
      </span>
    </>
  );
}
