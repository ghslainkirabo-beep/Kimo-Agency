import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { Link, T } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { PageHero } from "@/components/ui";
import { scholarships } from "@/content/pathways";

export const metadata: Metadata = { alternates: { canonical: "/scholarships", languages: languages("/scholarships") }, openGraph: { url: "/scholarships", images: ["/opengraph-image"] }, title: "Scholarships & study abroad", description: "Full and partial scholarships around the world, each linked to its official page — and help preparing a strong application." };

export default function Scholarships() {
  return (
    <div className="lv">
      <PageHero photo="px-students" icon="study" eyebrow="Study abroad" title="Scholarships, full and partial."
        intro="Official scholarship programmes around the world. Each card opens the official page — we never charge for a scholarship, and we help you prepare a strong application.">
        <Link href="/plan?for=study" className="btn btn-primary"><T>{"Help me apply"}</T><Icon name="arrow" size={18} /></Link>
        <Link href="/study" className="btn btn-ghost"><Icon name="study" size={18} /><T>{"Study with KIMO"}</T></Link>
      </PageHero>
      <section className="mx-auto max-w-6xl px-5 pb-20 pt-8">
        <div className="lv-cards">
          {scholarships.map((s) => (
            <a key={s.id} href={s.url} target="_blank" rel="noopener" className="lv-opp group">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
                  <span className="lv-chip lv-chip-accent"><span className={`fi fi-${s.code} rounded-[2px]`} /><T>{s.country}</T></span>
                  <span className="lv-chip lv-chip-soft"><T>{s.cover}</T></span>
                </div>
                <h2 className="lv-opp-t">{s.name}</h2>
                <p className="mt-1 text-sm font-medium text-[var(--lv-muted)]"><T>{s.level}</T></p>
                <p className="mt-3 text-sm leading-relaxed text-[var(--lv-muted)]"><T>{s.note}</T></p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 border-t border-[var(--lv-border)] pt-4 text-sm font-semibold text-[var(--lv-primary)]"><T>{"Official site"}</T><Icon name="arrow" size={14} className="-rotate-45 transition group-hover:translate-x-0.5" /></span>
            </a>
          ))}
        </div>
        <p className="mt-6 text-sm text-[var(--lv-muted)]"><T>{"Deadlines, amounts and who can apply change every year. The official page is always the one that counts."}</T></p>
      </section>
    </div>
  );
}
