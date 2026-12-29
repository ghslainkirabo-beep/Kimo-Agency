import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { Link, T } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { PageHero } from "@/components/ui";
import { JobsBoard } from "@/components/jobs/JobsBoard";

export const metadata: Metadata = { alternates: { canonical: "/jobs", languages: languages("/jobs") }, openGraph: { url: "/jobs", images: ["/opengraph-image"] }, title: "Jobs in Rwanda", description: "Open jobs in Rwanda posted by KIMO staff after the employer confirms them — with the time left before each one closes." };

export default function Jobs() {
  return (
    <div className="lv">
      <PageHero slides="jobs" photo="px-office" icon="work" eyebrow="Jobs in Rwanda" title="Every open job, with the time left."
        intro="Posted by our staff after the employer confirms the job. Open jobs come first; closed ones stay below so you can see what was on offer.">
        <Link href="/jobs/abroad" className="btn btn-ghost"><Icon name="globe" size={18} /><T>{"Jobs abroad"}</T></Link>
        <Link href="/safety" className="btn btn-ghost"><Icon name="shield" size={18} /><T>{"Is this offer real?"}</T></Link>
      </PageHero>
      <section id="gigs" className="mx-auto max-w-6xl px-5 pb-20 pt-8"><h2 className="sr-only"><T>{"Open jobs in Rwanda"}</T></h2><JobsBoard region="rwanda" /></section>
    </div>
  );
}
