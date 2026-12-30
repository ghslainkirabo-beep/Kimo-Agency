import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { T } from "@/i18n/client";
import { HeroFrame } from "@/components/HeroFrame";
import { JobsBoard } from "@/components/jobs/JobsBoard";

export const metadata: Metadata = { alternates: { canonical: "/jobs", languages: languages("/jobs") }, openGraph: { url: "/jobs", images: ["/opengraph-image"] }, title: "Jobs in Rwanda", description: "Open jobs in Rwanda posted by KIMO staff after the employer confirms them — with the time left before each one closes." };

export default function Jobs() {
  return (
    <div className="lv">
      <HeroFrame set="jobs" />
      <section id="gigs" className="mx-auto max-w-6xl px-5 pb-20 pt-8"><h2 className="sr-only"><T>{"Open jobs in Rwanda"}</T></h2><JobsBoard region="rwanda" /></section>
    </div>
  );
}
