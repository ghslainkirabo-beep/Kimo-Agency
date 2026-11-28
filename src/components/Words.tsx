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
          <span key={i} className="w" style={{ ["--i" as string]: i }}>{w}{i < words.length - 1 ? " " : ""}</span>
        ))}
      </span>
    </>
  );
}
