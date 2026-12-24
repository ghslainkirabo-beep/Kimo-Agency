import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { Link, T } from "@/i18n/client";
import { DestinationGrid } from "@/components/DestinationGrid";
import { Icon } from "@/components/Icon";
import { Checklist, CtaBand, Faq, Feature, PageHero, Section } from "@/components/ui";

export const metadata: Metadata = {
  alternates: { canonical: "/study", languages: languages("/study") }, openGraph: { url: "/study", images: ["/opengraph-image"] }, title: "Study abroad & in Rwanda", description: "University choice, admission, scholarships search and the student visa — planned with you in Kigali." };

export default function Study() {
  return (
    <>
      <PageHero photo="study-grads" icon="study" eyebrow="Study" title="Your degree abroad, without the guesswork."
        intro="We help you choose a course you can afford, apply to schools that accept your diploma, find scholarships you qualify for, and build a student-visa file that is complete.">
        <Link href="/plan?for=study" className="btn btn-primary"><T>{"Start my study plan"}</T> <Icon name="arrow" size={18} /></Link>
        <Link href="#documents" className="btn btn-ghost"><T>{"What documents do I need?"}</T></Link>
      </PageHero>

      <Section eyebrow="What we do" title="From choosing to arriving.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Feature icon="map" title="Course & school choice" text="Programs that match your grades, language and budget — with the real total cost, not just tuition." />
          <Feature icon="doc" title="Applications & admission" text="Forms, personal statement review, recommendation letters and deadlines kept for you." />
          <Feature icon="spark" title="Scholarship search" text="Scholarships and bursaries you actually qualify for, and how to apply in time." />
          <Feature icon="visa" title="Student visa file" text="The embassy checklist for your country, proof of funds guidance and the appointment." />
          <Feature icon="hotel" photo="apartment" title="Housing & arrival" text="Student housing options, airport pickup and your first-week checklist." />
          <Feature icon="doc" photo="classroom" title="Exam preparation & booking" text="IELTS, TOEFL, DELF, Duolingo English Test, SAT: which one your school accepts, booking the date and practice materials." />
          <Feature icon="users" title="Parents in the loop" text="Families can follow the progress and payments with the student's permission." />
        </div>
      </Section>

      <Section eyebrow="Popular for studies" title="Where Rwandan students go." intro="Tap a country to start a plan for it.">
        <DestinationGrid only="study" />
      </Section>

      <Section id="documents" eyebrow="Documents" title="What you usually need." intro="Every country is different — you get a personal checklist for yours. Most student visas ask for:">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card p-6 sm:p-8"><Checklist items={["Passport valid for the whole study period", "Admission or acceptance letter from the school", "Academic transcripts and diplomas (often translated)", "Language test results (IELTS, TOEFL, DELF…) if required", "Proof you can pay tuition and living costs", "Passport photos and the visa application form"]} /></div>
          <div className="card flex flex-col justify-between p-6 sm:p-8">
            <div>
              <p className="eyebrow"><T>{"Honest note"}</T></p>
              <p className="mt-3 text-xl font-semibold tracking-tight"><T>{"Nobody can promise you a visa."}</T></p>
              <p className="mt-2 text-ink-2"><T>{"The embassy decides. We make your file complete and correct — and tell you plainly if your case is weak before you spend money on fees."}</T></p>
            </div>
            <Link href="/plan?for=study" className="btn btn-primary mt-6 self-start"><T>{"Get my checklist"}</T></Link>
          </div>
        </div>
      </Section>

      <Section id="rwanda" eyebrow="Study in Rwanda" title="Coming to Rwanda to study?" intro="For students from abroad and Rwandans choosing a local university: program choice, admission and — for foreigners — the student permit and a place to live in Kigali.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Feature icon="study" photo="campus" title="Choose a university" text="Public and private universities in Rwanda, compared on program, language and fees." />
          <Feature icon="visa" photo="passport-stamps" title="Student permit" text="For international students: the documents and steps for a Rwandan study permit." />
          <Feature icon="home" photo="kigali" title="Settle in Kigali" text="Housing near campus, SIM card, bank account and getting around." />
        </div>
      </Section>

      <Section className="haze" eyebrow="Questions" title="Before you ask."><Faq /></Section>
      <CtaBand title="Let's find your school." />
    </>
  );
}
