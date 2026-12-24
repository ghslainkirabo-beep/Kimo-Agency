import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { Link, T } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { PageHero } from "@/components/ui";
import { docServices } from "@/content/pathways";
import { CvBuilder } from "@/components/docs/CvBuilder";
import { CoverLetter } from "@/components/docs/CoverLetter";

export const metadata: Metadata = { alternates: { canonical: "/documents", languages: languages("/documents") }, openGraph: { url: "/documents", images: ["/opengraph-image"] }, title: "Visa, passport, CV & documents", description: "Visa and passport applications, police clearance, translations — plus a CV builder and a free cover-letter template." };

export default function Documents() {
  const svc = docServices.filter((d) => d.id !== "cv" && d.id !== "cover");
  return (
    <div className="lv">
      <PageHero photo="px-passport" icon="doc" eyebrow="Documents" title="Every paper your move needs."
        intro="Visa and passport applications with an advisor, official links for the rest — and a CV and cover letter you can make right here.">
        <a href="#cv" className="btn btn-primary"><T>{"Build my CV"}</T><Icon name="arrow" size={18} /></a>
        <a href="#cover" className="btn btn-ghost"><T>{"Free cover letter"}</T></a>
      </PageHero>

      <section className="mx-auto max-w-6xl px-5 pt-8">
        <div className="lv-cards">
          {svc.map((d) => (
            <article key={d.id} id={d.id} className="lv-opp scroll-mt-28">
              <div>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--lv-primary-10)] text-[var(--lv-primary)]"><Icon name={d.icon} size={20} /></span>
                <h2 className="mt-4 font-display text-xl font-bold"><T>{d.title}</T></h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--lv-muted)]"><T>{d.text}</T></p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2 border-t border-[var(--lv-border)] pt-4">
                <Link href={`/plan?for=visit`} className="lv-btn lv-btn-sm"><T>{"Ask an advisor"}</T></Link>
                {d.links?.map((l) => l.url.startsWith("http")
                  ? <a key={l.url} href={l.url} target="_blank" rel="noopener" className="lv-btn-outline lv-btn-sm"><T>{l.label}</T><Icon name="arrow" size={13} className="-rotate-45" /></a>
                  : <Link key={l.url} href={l.url} className="lv-btn-outline lv-btn-sm"><T>{l.label}</T></Link>)}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="cv" className="mx-auto max-w-6xl scroll-mt-28 px-5 pt-20">
        <p className="lv-eyebrow"><T>{"CV preparation"}</T></p>
        <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl"><T>{"Make your CV in minutes."}</T></h2>
        <p className="mt-3 max-w-2xl text-[15.5px] text-[var(--lv-muted)]"><T>{"Type once and watch it fill in. The Simple template is free; premium designs unlock for $1–$3 when you download or share."}</T></p>
        <div className="mt-8"><CvBuilder /></div>
      </section>

      <section id="cover" className="mx-auto max-w-6xl scroll-mt-28 px-5 pb-24 pt-20">
        <p className="lv-eyebrow"><T>{"Cover letter"}</T></p>
        <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl"><T>{"A cover letter that gets read — free."}</T></h2>
        <p className="mt-3 max-w-2xl text-[15.5px] text-[var(--lv-muted)]"><T>{"Four short answers turn into a clear, polite letter you can download."}</T></p>
        <div className="mt-8"><CoverLetter /></div>
      </section>
    </div>
  );
}
