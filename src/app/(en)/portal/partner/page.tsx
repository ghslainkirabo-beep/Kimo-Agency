import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { HeroFrame } from "@/components/HeroFrame";
import { Section } from "@/components/ui";
import { Link, T } from "@/i18n/client";

export const metadata: Metadata = {
  alternates: { canonical: "/portal/partner", languages: languages("/portal/partner") }, openGraph: { url: "/portal/partner", images: ["/opengraph-image"] },
  title: "Partners portal — opening soon",
  description: "A place for schools, agencies and travel partners to share programmes and follow students. Tell us about your organisation.",
};

export default function Portal() {
  return (
    <>
      <HeroFrame set="opportunities" />
      <Section id="soon" eyebrow="Opening soon" title="Be the first to know.">
        <div className="flex flex-wrap gap-3">
          <Link href="/contact" className="btn btn-primary"><T>{"Tell us what you need"}</T></Link>
          <Link href="/opportunities" className="btn btn-ghost"><T>{"All opportunities"}</T></Link>
        </div>
      </Section>
    </>
  );
}
