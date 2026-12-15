"use client";
import { useRef, useState, type ReactNode } from "react";
import { T, useT } from "@/i18n/client";
import { haptic } from "@/lib/haptics";
import { Icon } from "./Icon";

// A shelf (2 Dec 2026): several home sections share one place. A glass segmented control picks the
// panel; the new panel glides in from the side you moved toward, with a soft blur, and its cards sit
// in one row you swipe left or right.
// 15 Dec 2026: a panel is built the first time it opens. The first page stays light (about 700 fewer
// nodes on the home page), and every panel still has its own link right below it for search engines.
export type ShelfPanel = { id: string; label: string; icon: string; intro?: string; content: ReactNode };

// 9 Dec 2026 (the boss): a card can drive the shelf from outside (its own segment bar and arrows),
// so the active panel can come in as a prop. Without the prop the shelf keeps its own state.
export function Shelf({ panels, label, index, onIndex }: { panels: ShelfPanel[]; label: string; index?: number; onIndex?: (i: number) => void }) {
  const tx = useT();
  const [own, setOwn] = useState(0);
  const on = index ?? own;
  const [built, setBuilt] = useState<number[]>([on]);
  const builtNow = built.includes(on) ? built : [...built, on];
  const [dir, setDir] = useState<"l" | "r" | "">("");
  const tabs = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);
  const go = (i: number) => {
    if (i === on || i < 0 || i >= panels.length) return;
    setDir(i > on ? "r" : "l"); setOwn(i); onIndex?.(i); haptic("tick");
    setBuilt((b) => (b.includes(i) ? b : [...b, i]));
    tabs.current?.querySelectorAll<HTMLElement>("[role=tab]")[i]?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  };
  return (
    <div className="shelf" onTouchStart={(e) => { touch.current = e.touches[0].clientX; }} onTouchEnd={(e) => { const d = (touch.current ?? 0) - e.changedTouches[0].clientX; if (Math.abs(d) > 48) { const n = on + (d > 0 ? 1 : -1); if (n >= 0 && n < panels.length) go(n); } touch.current = null; }}>
      <div className="shelf-scroll">
      <div ref={tabs} role="tablist" aria-label={tx(label)} className="shelf-tabs" style={{ ["--n" as string]: panels.length, ["--i" as string]: on }}
        onKeyDown={(e) => { if (e.key === "ArrowRight") go(Math.min(on + 1, panels.length - 1)); if (e.key === "ArrowLeft") go(Math.max(on - 1, 0)); }}>
        <span aria-hidden className="shelf-pill" />
        {panels.map((p, i) => (
          <button key={p.id} role="tab" type="button" id={`tab-${p.id}`} aria-selected={on === i} aria-controls={`panel-${p.id}`} tabIndex={on === i ? 0 : -1}
            onClick={() => go(i)} className="shelf-tab">
            <Icon name={p.icon} size={17} /><span><T>{p.label}</T></span>
          </button>
        ))}
      </div>
      </div>
      {panels.map((p, i) => builtNow.includes(i) && (
        <div key={p.id} role="tabpanel" id={`panel-${p.id}`} aria-labelledby={`tab-${p.id}`} hidden={on !== i}
          className="shelf-panel" data-dir={dir || undefined}>
          {p.intro && <p className="shelf-intro"><T>{p.intro}</T></p>}
          {p.content}
        </div>
      ))}
    </div>
  );
}
