"use client";
import { useRef, useState, type ReactNode } from "react";
import { T, useT } from "@/i18n/client";
import { haptic } from "@/lib/haptics";
import { Icon } from "./Icon";

// A shelf (2 Dec 2026): several home sections share one place. A glass segmented control picks the
// panel; the new panel glides in from the side you moved toward, with a soft blur, and its cards sit
// in one row you swipe left or right. Every panel stays in the page (hidden ones too) for search engines.
export type ShelfPanel = { id: string; label: string; icon: string; intro?: string; content: ReactNode };

export function Shelf({ panels, label }: { panels: ShelfPanel[]; label: string }) {
  const tx = useT();
  const [on, setOn] = useState(0);
  const [dir, setDir] = useState<"l" | "r" | "">("");
  const tabs = useRef<HTMLDivElement>(null);
  const go = (i: number) => {
    if (i === on) return;
    setDir(i > on ? "r" : "l"); setOn(i); haptic("tick");
    tabs.current?.querySelectorAll<HTMLElement>("[role=tab]")[i]?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  };
  return (
    <div className="shelf">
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
      {panels.map((p, i) => (
        <div key={p.id} role="tabpanel" id={`panel-${p.id}`} aria-labelledby={`tab-${p.id}`} hidden={on !== i}
          className="shelf-panel" data-dir={dir || undefined}>
          {p.intro && <p className="shelf-intro"><T>{p.intro}</T></p>}
          {p.content}
        </div>
      ))}
    </div>
  );
}
