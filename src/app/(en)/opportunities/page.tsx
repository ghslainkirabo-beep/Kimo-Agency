import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { Feature, PageHero, Section } from "@/components/ui";

export const metadata: Metadata = {
  alternates: { canonical: "/opportunities", languages: languages("/opportunities") }, openGraph: { url: "/opportunities", images: ["/opengraph-image"] },
  title: "Opportunities — jobs abroad and portals",
  description: "Checked jobs abroad, and one portal each for jobseekers, employers and partners.",
};

export default function OpportunitiesPage() {
  return (
    <>
      <PageHero photo="work-engineer" icon="work" eyebrow="Opportunities" title="Work, hire or partner."
        intro="Checked jobs abroad, and one portal for each of you: jobseekers, employers and partners." />
      <Section id="doors" eyebrow="Choose your door" title="One place, four doors.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div><Feature morph icon="work" badge="Jobs" tags={["Work permits", "Checked offers"]} title="Jobs abroad" text="Work permits and checked job offers — never pay to reserve a job." href="/work" /></div>
          <div><Feature icon="users" photo="graduate" badge="Open" tags={["Profile", "Journey"]} title="Jobseekers portal" text="Your profile, your countries and every step of your journey, in one account." href="/join" /></div>
          <div><Feature icon="doc" photo="handshake-office" badge="Opening soon" tags={["Hiring"]} title="Employers portal" text="Post checked jobs and follow candidates. Opening soon." href="/portal/employer" /></div>
          <div><Feature icon="globe" photo="handshake" badge="Opening soon" tags={["Schools", "Agencies"]} title="Partners portal" text="For schools, agencies and travel partners. Opening soon." href="/portal/partner" /></div>
        </div>
      </Section>
    </>
  );
}
