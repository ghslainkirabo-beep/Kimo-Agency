"use client";
import { useEffect, useState } from "react";
import { useT } from "@/i18n/client";

type Item = { id: string; label: string };
const slug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").slice(0, 40);

/**
 * "On this page": one chip per section of a long page (read from each section's
 * eyebrow), with the section you are reading lit up. Shown only when a page has 3+ sections.
 */
export function PageJump() {
  const tx = useT();
  const [items, setItems] = useState<Item[]>([]);
  const [on, setOn] = useState("");

  useEffect(() => {
    const secs = Array.from(document.querySelectorAll<HTMLElement>("main section")).filter((s) => s.querySelector(":scope > .eyebrow, :scope > div > .eyebrow, :scope .eyebrow"));
    const list: Item[] = [];
    for (const s of secs) {
      const e = s.querySelector(".eyebrow");
      const label = e?.textContent?.trim();
      if (!label || list.some((i) => i.label === label)) continue;
      if (!s.id) s.id = slug(label) || `s${list.length}`;
      s.style.scrollMarginTop ||= "7rem";
      list.push({ id: s.id, label });
    }
    setItems(list.length >= 3 ? list : []);
    if (list.length < 3) return;
    const io = new IntersectionObserver((es) => {
      const vis = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (vis) setOn(vis.target.id);
    }, { rootMargin: "-30% 0px -60% 0px" });
    list.forEach((i) => { const el = document.getElementById(i.id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, []);

  if (!items.length) return null;
  return (
    <nav aria-label={tx("On this page")} className="page-jump">
      <span className="page-jump-label">{tx("On this page")}</span>
      {items.map((i) => (
        <a key={i.id} href={`#${i.id}`} onClick={(e) => { const el = document.getElementById(i.id); if (!el) return; e.preventDefault(); el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); history.replaceState(null, "", `#${i.id}`); }} className={i.id === on ? "on" : ""} aria-current={i.id === on ? "location" : undefined}>{i.label}</a>
      ))}
    </nav>
  );
}
