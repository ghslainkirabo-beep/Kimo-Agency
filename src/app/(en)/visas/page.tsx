import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { Link, T } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { VisaFinder } from "@/components/VisaFinder";
import { Checklist, CtaBand, Faq, Feature, PageHero, Section } from "@/components/ui";

export const metadata: Metadata = {
  alternates: { canonical: "/visas", languages: languages("/visas") }, openGraph: { url: "/visas", images: ["/opengraph-image"] }, title: "Visas — documents, forms & appointments", description: "Tourist, business, family-visit, student and work visas — the right documents, forms and appointments." };

const types = [
  { icon: "plane", t: "Tourist visa", d: "Holidays, events and sightseeing — including Schengen (Europe), UK, USA, Canada, UAE and more." },
  { icon: "work", t: "Business visa", d: "Meetings, conferences and trade fairs, with the invitation letter checked." },
  { icon: "heart", t: "Family visit", d: "Visiting relatives abroad: invitation, proof of relationship and host documents." },
  { icon: "study", t: "Student visa", d: "After admission: funds, accommodation and the embassy's student checklist." },
  { icon: "doc", t: "Work visa", d: "With a confirmed employer and contract — never on a tourist visa." },
  { icon: "globe", t: "Transit & others", d: "Airport transit, medical travel and special cases — ask us." },
];

const flow = ["Personal checklist for your visa and country", "Forms filled and checked with you", "Appointment booked at the embassy or visa centre", "Interview and biometrics preparation", "File submitted — we follow it until the decision"];

export default function Visas() {
  return (
    <>
      <PageHero slides="visa" photo="visa-passport" icon="visa" eyebrow="Visas" title="The right visa, a complete file." intro="Most refusals come from missing papers, weak proof or the wrong visa type. We get those right with you — then the embassy decides.">
        <Link href="#finder" className="btn btn-primary"><T>{"Find my visa"}</T> <Icon name="arrow" size={18} /></Link>
        <Link href="/plan?for=visit" className="btn btn-ghost"><T>{"Start my visa"}</T></Link>
      </PageHero>

      <Section id="finder" eyebrow="Visa finder" title="Which visa do I need?" intro="Pick your passport, where you are going and why.">
        <VisaFinder />
      </Section>

      <Section eyebrow="Visa types" title="Every kind of visa.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {types.map((x) => <Feature key={x.t} icon={x.icon} title={x.t} text={x.d} />)}
        </div>
      </Section>

      <Section eyebrow="How it works" title="Five steps, one person on your file.">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <ol className="card divide-y divide-line">
            {flow.map((f, i) => (
              <li key={f} className="reveal flex items-center gap-4 p-5 sm:px-7" style={{ transitionDelay: `${i * 70}ms` }}>
                <span className="tnum grid size-10 shrink-0 place-items-center rounded-full bg-bg-2 font-semibold">{i + 1}</span>
                <span className="text-[16px]"><T>{f}</T></span>
              </li>
            ))}
          </ol>
          <div className="card p-6 sm:p-8">
            <p className="eyebrow"><T>{"Usually asked for"}</T></p>
            <div className="mt-5"><Checklist items={["Passport (valid 6+ months, with blank pages)", "Recent photos to the embassy's size", "Bank statements or a sponsor's letter", "Travel plan: tickets on hold and hotel booking", "Invitation letter, if visiting someone", "Proof of ties to Rwanda: job, studies, family"]} /></div>
            <p className="mt-6 rounded-2xl bg-bg-2 p-4 text-sm text-ink-2"><T>{"We never make or change documents. A false paper can get you banned from a country for years."}</T></p>
          </div>
        </div>
      </Section>

      <Section className="haze" eyebrow="Questions" title="Good to know."><Faq /></Section>
      <CtaBand title="Let's start your file." />
    </>
  );
}
