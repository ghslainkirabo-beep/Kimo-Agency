import type { Metadata } from "next";
import { PageHero } from "@/components/ui";
import { company } from "@/content/site";

export const metadata: Metadata = {
  alternates: { canonical: "/privacy" }, title: "Privacy notice" };

const parts: [string, string][] = [
  ["Who we are", "KIMO Travel Agency, Kigali, Rwanda, is responsible for the personal data you give us on this website. We follow Rwanda's Law Nº 058/2021 on the protection of personal data and privacy."],
  ["What we collect", "Only what you type into our forms: your name, phone number, email (optional), where and why you want to travel, and your message. We do not ask for passports or diplomas on this website."],
  ["Why", "To contact you about your request and prepare your plan. We do not sell your data or use it for advertising."],
  ["Who can see it", "Only KIMO Travel Agency staff who handle your request. Our technical providers (website hosting and database) store it for us under contract."],
  ["Where it is stored", "On secure servers of our providers. Where data is kept outside Rwanda, we do so only as allowed by the National Cyber Security Authority (NCSA)."],
  ["How long", "As long as needed for your request, then up to the period the law requires for our records. You can ask us to delete it earlier."],
  ["Your rights", "You can ask to see, correct or delete your data, or withdraw your consent, at any time — contact us and we answer without charge."],
  ["If something goes wrong", "If your data is ever exposed, we inform the NCSA within 48 hours and tell you what happened and what to do."],
];

export default function Privacy() {
  return (
    <>
      <PageHero icon="shield" eyebrow="Privacy" title="Your data, in plain words." intro="What we keep, why, and how to have it deleted." />
      <article className="mx-auto max-w-3xl space-y-8 px-5 pt-10">
        <p className="chip chip-todo max-w-full !whitespace-normal">Draft — to be confirmed with our Data Protection Officer before launch</p>
        {parts.map(([h, t]) => (
          <section key={h} className="reveal"><h2 className="text-xl font-semibold tracking-tight">{h}</h2><p className="mt-2 leading-relaxed text-ink-2">{t}</p></section>
        ))}
        <section><h2 className="text-xl font-semibold tracking-tight">Contact</h2><p className="mt-2 text-ink-2">Data Protection Officer: {company.emails[0] ?? "contact details to add"}.</p></section>
      </article>
    </>
  );
}
