import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { Link, T } from "@/i18n/client";
import { FareForm } from "@/components/FareForm";
import { Skyscanner } from "@/components/Skyscanner";
import { Icon } from "@/components/Icon";
import { CtaBand, Feature, PageHero, Section } from "@/components/ui";
import { rwandaTrips } from "@/content/site";

export const metadata: Metadata = {
  alternates: { canonical: "/travel", languages: languages("/travel") }, title: "Flights, stays & Rwanda safaris", description: "Best-fare flights, hotels and stays worldwide, and gorilla trekking, Akagera and Nyungwe trips in Rwanda." };

export default function Travel() {
  return (
    <>
      <PageHero photo="plane-wing" icon="plane" eyebrow="Travel" title="Flights, stays and Rwanda — arranged." intro="Tell us the trip. We compare airlines and hotels and send you real options with the full price. Pay once you are happy.">
        <Link href="#flights" className="btn btn-primary"><T>{"Request fares"}</T> <Icon name="arrow" size={18} /></Link>
        <Link href="#rwanda" className="btn btn-ghost"><T>{"Explore Rwanda"}</T></Link>
      </PageHero>

      <Section id="flights" eyebrow="Flights" title="Where are you flying?" intro="One-way, return, multi-city or a whole group. An advisor sends you real fares, usually the same working day.">
        <Skyscanner />
        <div className="mt-8"><FareForm /></div>
        <p className="mt-3 text-sm text-ink-3"><T>{"Instant online booking is on our roadmap. Today a person checks every fare and rule for you."}</T></p>
      </Section>

      <Section id="stays" eyebrow="Stays" title="A good place to sleep, near what matters.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Feature icon="hotel" title="Hotels" text="From simple to luxury, near your embassy appointment, campus or meeting." />
          <Feature icon="home" photo="apartment" title="Apartments & long stays" text="For students and families moving: monthly stays while you find a home." />
          <Feature icon="users" photo="auditorium" title="Groups & events" text="Conferences, weddings, sports teams and church groups — rooms and transfers together." />
        </div>
      </Section>

      <Section id="rwanda" eyebrow="Explore Rwanda" title="The land of a thousand hills.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rwandaTrips.map((t) => <Feature key={t.name} icon="leaf" photo={t.photo} title={t.name} text={<><span className="font-medium text-ink"><T>{t.place}</T> · <T>{t.days}</T></span><br /><T>{t.note}</T></>} href="/tours" />)}
          <Feature tone="night" icon="spark" photo="advisor" title="Made for you" text="Mix them, add Kigali, or plan for a diaspora family visit. Tell us who is coming." href="/plan?for=travel" />
        </div>
      </Section>

      <Section id="business" eyebrow="For companies" title="Business travel, handled." intro="For companies, NGOs and institutions in Rwanda: one contact for every trip your team takes.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Feature icon="plane" title="Tickets & changes" text="Fares compared, bookings, date changes and refunds handled for your staff." />
          <Feature icon="visa" title="Visas for missions" text="Business visas and invitation letters for conferences and field missions." />
          <Feature icon="users" photo="office-team" title="Events & groups" text="Delegations, conferences and incentive trips — flights, rooms and transfers together." href="/contact" />
        </div>
      </Section>

      <Section id="extras" eyebrow="And the rest" title="The small things that save a trip.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Feature icon="umbrella" photo="traveler" title="Travel insurance" text="Medical and trip cover — often required for Schengen and student visas." />
          <Feature icon="car" photo="safari-elephant" title="Car hire & transfers" text="Airport pickup in Kigali and abroad, drivers and 4×4 for safaris." />
          <Feature icon="globe" photo="kigali" title="Arrival tips" text="SIM card, money, transport and what to do in the first 48 hours." />
        </div>
      </Section>
      <CtaBand title="Where to next?" />
    </>
  );
}
