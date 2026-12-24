import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { Link, T } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { Checklist, PageHero } from "@/components/ui";
import { relocate, relocateDocs } from "@/content/pathways";

export const metadata: Metadata = { alternates: { canonical: "/relocate", languages: languages("/relocate") }, openGraph: { url: "/relocate", images: ["/opengraph-image"] }, title: "Live & relocate abroad", description: "Countries to live and settle in, what they offer, and the documents you will need — with each country's official immigration page." };

export default function Relocate() {
  return (
    <div className="lv">
      <PageHero photo="px-dubai" icon="home" eyebrow="Live & relocate" title="Move for good — with every paper ready."
        intro="What each country offers, the documents most countries ask for, and the official page that decides. We prepare the file with you.">
        <Link href="/plan?for=live" className="btn btn-primary"><T>{"Plan my move"}</T><Icon name="arrow" size={18} /></Link>
      </PageHero>
      <section className="mx-auto grid max-w-6xl gap-10 px-5 pt-10 lg:grid-cols-[1fr_22rem]">
        <div className="grid gap-4">
          {relocate.map((c) => (
            <article key={c.code} id={c.code} className="lv-opp scroll-mt-28">
              <div className="flex items-center gap-3"><span className={`fi fi-${c.code} rounded-[3px] text-2xl`} /><h2 className="font-display text-2xl font-bold"><T>{c.country}</T></h2></div>
              <ul className="mt-4 grid gap-2">{c.benefits.map((b) => <li key={b} className="flex gap-2 text-[15px]"><Icon name="check" size={16} className="mt-0.5 shrink-0 text-[var(--lv-primary)]" /><T>{b}</T></li>)}</ul>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--lv-border)] pt-4">
                <span className="text-xs text-[var(--lv-muted)]"><T>{"Who qualifies is decided by"}</T> <T>{c.source}</T></span>
                <a href={c.url} target="_blank" rel="noopener" className="lv-btn lv-btn-sm"><T>{"Official page"}</T><Icon name="arrow" size={14} className="-rotate-45" /></a>
              </div>
            </article>
          ))}
        </div>
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="lv-opp">
            <p className="lv-eyebrow"><T>{"Requirements"}</T></p>
            <h2 className="mt-2 font-display text-xl font-bold"><T>{"Documents you will need"}</T></h2>
            <div className="mt-4"><Checklist items={relocateDocs} /></div>
            <p className="mt-4 text-xs text-[var(--lv-muted)]"><T>{"Each country lists its exact set on its official page — rules change, so we check it with you before you apply."}</T></p>
            <Link href="/documents" className="lv-btn mt-4 w-full"><T>{"Get documents ready"}</T></Link>
          </div>
        </aside>
      </section>
      <div className="pb-20" />
    </div>
  );
}
