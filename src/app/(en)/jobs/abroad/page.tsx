import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { Link, T } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { HeroFrame } from "@/components/HeroFrame";
import { JobsBoard } from "@/components/jobs/JobsBoard";
import { destinations, destSlug } from "@/content/site";

export const metadata: Metadata = { alternates: { canonical: "/jobs/abroad", languages: languages("/jobs/abroad") }, openGraph: { url: "/jobs/abroad", images: ["/opengraph-image"] }, title: "Jobs abroad", description: "Checked jobs abroad posted by KIMO staff, and the countries where we help with work permits." };

export default function JobsAbroad() {
  const work = destinations.filter((d) => d.for.includes("work"));
  return (
    <div className="lv">
      <HeroFrame set="abroad" />
      <section className="mx-auto max-w-6xl px-5 pt-8"><JobsBoard region="abroad" /></section>
      <section className="mx-auto max-w-6xl px-5 pb-20 pt-16">
        <p className="lv-eyebrow"><T>{"Where we help with work permits"}</T></p>
        <h2 className="mt-3 font-display text-3xl font-bold tracking-tight"><T>{"Countries we work with"}</T></h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {work.map((d) => (
            <Link key={d.code} href={`/destinations/${destSlug(d.country)}`} className="lv-opp flex-row items-center gap-3 !p-4">
              <span className={`fi fi-${d.code} rounded-[3px] text-2xl`} />
              <span className="min-w-0 flex-1"><span className="block font-semibold"><T>{d.country}</T></span><span className="block text-sm text-[var(--lv-muted)]"><T>{d.city}</T> · {d.currency}</span></span>
              <Icon name="arrow" size={16} className="text-[var(--lv-primary)]" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
