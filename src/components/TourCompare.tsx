"use client";
import { Link, T } from "@/i18n/client";
import { useSearchParams } from "next/navigation";
import { tours } from "@/content/tours";
import { Days, Price } from "./Money";
import { TourArt } from "./TourArt";

export function TourCompare() {
  const ids = (useSearchParams().get("ids") ?? "").split(",").filter(Boolean);
  const list = ids.map((id) => tours.find((t) => t.slug === id)).filter((t): t is (typeof tours)[number] => !!t).slice(0, 3);
  if (list.length < 2) return <p className="text-ink-2"><T>{"Pick two or three trips to compare."}</T> <Link href="/tours" className="font-semibold underline"><T>{"Browse tours"}</T></Link></p>;
  const rows: [string, (t: (typeof tours)[number]) => React.ReactNode][] = [
    ["Length", (t) => <Days n={t.days} />],
    ["Countries", (t) => t.countries.map((c) => <span key={c} className={`fi fi-${c} mr-1 rounded-[2px]`} />)],
    ["Start → end", (t) => <><T>{t.start}</T> → <T>{t.end}</T></>],
    ["Style", (t) => t.style.map((s, i) => <span key={s}>{i ? " · " : ""}<T>{s}</T></span>)],
    ["Comfort levels", (t) => t.comfort.map((s, i) => <span key={s}>{i ? " · " : ""}<T>{s}</T></span>)],
    ["Highlights", (t) => <ul className="space-y-1">{t.highlights.map((h) => <li key={h}>• <T>{h}</T></li>)}</ul>],
    ["Best time", (t) => <T>{t.bestTime}</T>],
    ["Estimated price per person", (t) => <><T>{"From"}</T> <Price usd={t.from} className="font-semibold" /></>],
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
                  <p className="p-4 font-semibold"><T>{t.name}</T></p>
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, f]) => (
            <tr key={label}>
              <td className="border-t border-line p-3 align-top text-sm font-semibold text-ink-3"><T>{label}</T></td>
              {list.map((t) => <td key={t.slug} className="border-t border-line p-3 align-top">{f(t)}</td>)}
            </tr>
          ))}
          <tr><td />{list.map((t) => <td key={t.slug} className="p-3"><Link href={`/tours/${t.slug}`} className="btn btn-primary w-full"><T>{"Request"}</T></Link></td>)}</tr>
        </tbody>
      </table>
    </div>
  );
}
