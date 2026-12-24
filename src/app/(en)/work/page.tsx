import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { Link, T } from "@/i18n/client";
import { DestinationGrid } from "@/components/DestinationGrid";
import { Icon } from "@/components/Icon";
import { Checklist, CtaBand, Feature, PageHero, Section } from "@/components/ui";
import { company } from "@/content/site";

export const metadata: Metadata = {
  alternates: { canonical: "/work", languages: languages("/work") }, openGraph: { url: "/work", images: ["/opengraph-image"] }, title: "Work abroad & in Rwanda", description: "Work permits, checked job offers, CV and interview preparation — and a contract you understand before you travel." };

export default function Work() {
  return (
    <>
      <PageHero photo="work-engineer" icon="work" eyebrow="Work" title="A real job abroad. Checked before you go."
        intro="We help with work permits and only share offers we have confirmed with the employer. You read and understand the contract before you travel — and you never pay to reserve a job.">
        <Link href="/plan?for=work" className="btn btn-primary"><T>{"Start my work plan"}</T> <Icon name="arrow" size={18} /></Link>
        <Link href="/safety" className="btn btn-ghost"><Icon name="shield" size={18} /> <T>{"Is my offer real?"}</T></Link>
      </PageHero>

      <section className="mx-auto max-w-6xl px-5 pt-10">
        <div className="card reveal relative flex flex-col gap-4 overflow-hidden p-6 pl-8 sm:flex-row sm:items-center sm:justify-between">
          <span aria-hidden className="absolute inset-y-5 left-0 w-1 rounded-r-full bg-[var(--gold)]" />
          <div className="flex gap-4">
            <span className="clay-tile size-11 shrink-0 text-teal-ink"><Icon name="shield" size={22} /></span>
            <div>
              <p className="font-semibold"><T>{company.licence ? "Recruitment for jobs abroad is licensed work." : "Ask any agency for its licence — including us."}</T></p>
              <p className="mt-1 text-[15px] text-ink-2"><T>{company.licence ? "Our licence from the Ministry of Public Service and Labour (MIFOTRA) is shown here." : "In Rwanda, recruiting for jobs abroad needs a licence from the Ministry of Public Service and Labour (MIFOTRA). Never pay anyone who cannot show one."}</T></p>
            </div>
          </div>
          {company.licence && <span className="chip shrink-0"><T>{company.licence}</T></span>}
        </div>
      </section>

      <Section eyebrow="What we do" title="Everything a safe move needs.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Feature icon="doc" photo="passport-africa" title="Work permit & visa" text="The right permit for the job and country, with every document checked twice." />
          <Feature icon="shield" photo="advisor" title="Checked job offers" text="We confirm the employer, the salary and the contract directly — before you see the offer." />
          <Feature icon="users" photo="books" title="CV for abroad" text="A CV the way employers in that country expect it, in their language." />
          <Feature icon="chat" photo="online-woman" title="Interview coaching" text="Practice for the real interview: questions, salary talk and video calls." />
          <Feature icon="spark" photo="handshake" title="Contract explained" text="We go through pay, hours, housing, deductions and return ticket line by line." />
          <Feature icon="plane" title="Departure & arrival" text="Ticket, medical, police clearance, and who to call when you land." />
        </div>
      </Section>

      <Section eyebrow="Where people work" title="Popular work destinations." intro="Live time and currency. Tap to plan for that country.">
        <DestinationGrid only="work" />
      </Section>

      <Section eyebrow="Before you sign" title="Seven checks we do with you.">
        <div className="card p-6 sm:p-8">
          <Checklist items={["The employer exists and the person you talk to really works there", "The contract names the job, salary, hours and place of work", "Work visa — never a tourist visa for a job", "Who pays the ticket, housing and medical insurance", "You keep your own passport at all times", "Notice period and how you can return home", "Copies of everything stay with you and your family"]} />
        </div>
      </Section>

      <Section id="rwanda" eyebrow="Work in Rwanda" title="Hiring or working in Rwanda?" intro="For people coming to work in Rwanda and for companies here that need staff: permits, placements and a clean, legal start.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Feature icon="visa" photo="passport-stamps" title="Work permits for Rwanda" text="For foreign professionals: the documents and steps to work legally in Rwanda." />
          <Feature icon="work" photo="construction" title="Local placements" text="Rwandans looking for work at home: CV, preparation and introductions." />
          <Feature icon="users" photo="handshake-office" title="For employers" text="Companies in Rwanda: tell us who you need, we find and check candidates." href="/contact" />
        </div>
      </Section>

      <CtaBand title="Start safe. Start here." />
    </>
  );
}
