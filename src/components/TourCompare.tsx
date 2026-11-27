"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { tours } from "@/content/tours";
import { TourArt } from "./TourArt";

export function TourCompare() {
  const ids = (useSearchParams().get("ids") ?? "").split(",").filter(Boolean);
  const list = ids.map((id) => tours.find((t) => t.slug === id)).filter((t): t is (typeof tours)[number] => !!t).slice(0, 3);
  if (list.length < 2) return <p className="text-ink-2">Pick two or three trips to compare. <Link href="/tours" className="font-semibold underline">Browse tours</Link></p>;
  const rows: [string, (t: (typeof tours)[number]) => React.ReactNode][] = [
    ["Length", (t) => `${t.days} day${t.days > 1 ? "s" : ""}`],
    ["Countries", (t) => t.countries.map((c) => <span key={c} className={`fi fi-${c} mr-1 rounded-[2px]`} />)],
    ["Start → end", (t) => `${t.start} → ${t.end}`],
    ["Style", (t) => t.style.join(" · ")],
    ["Comfort levels", (t) => t.comfort.join(" · ")],
    ["Highlights", (t) => <ul className="space-y-1">{t.highlights.map((h) => <li key={h}>• {h}</li>)}</ul>],
    ["Best time", (t) => t.bestTime],
    ["Price per person", () => "Written quote"],
  ];
  return (
    <div className="-mx-5 overflow-x-auto px-5">
      <table className="w-full min-w-[640px] border-separate border-spacing-0 text-left text-[15px]">
        <thead>
          <tr>
            <th className="w-40" />
            {list.map((t, i) => (
              <th key={t.slug} className="p-2 align-top">
                <Link href={`/tours/${t.slug}`} className="card block overflow-hidden">
                  <TourArt colors={t.art} seed={i} className="h-24 w-full" />
                  <p className="p-4 font-semibold">{t.name}</p>
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, f]) => (
            <tr key={label}>
              <td className="border-t border-line p-3 align-top text-sm font-semibold text-ink-3">{label}</td>
              {list.map((t) => <td key={t.slug} className="border-t border-line p-3 align-top">{f(t)}</td>)}
            </tr>
          ))}
          <tr><td />{list.map((t) => <td key={t.slug} className="p-3"><Link href={`/tours/${t.slug}`} className="btn btn-primary w-full">Request</Link></td>)}</tr>
        </tbody>
      </table>
    </div>
  );
}
