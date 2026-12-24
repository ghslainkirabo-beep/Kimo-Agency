import { T } from "@/i18n/client";
import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { PageHero } from "@/components/ui";
import { company } from "@/content/site";

export const metadata: Metadata = {
  alternates: { canonical: "/privacy", languages: languages("/privacy") }, openGraph: { url: "/privacy", images: ["/opengraph-image"] }, title: "Privacy notice",
  description: "What data KIMO Travel Agency keeps, why, how long it stays, who can see it, and how to have it deleted.",
};

const parts: [string, string][] = [
  ["Who we are", "KIMO Travel Agency, Kigali, Rwanda, is responsible for the personal data you give us on this website. We follow Rwanda's Law Nº 058/2021 on the protection of personal data and privacy."],
  ["What we collect", "Only what you type into our forms: your name, phone number, email (optional), where and why you want to travel, and your message. We do not ask for passports or diplomas on this website."],
  ["Why", "To contact you about your request and prepare your plan. We do not sell your data or use it for advertising."],
  ["Who can see it", "Only KIMO Travel Agency staff who handle your request. Our technical providers (website hosting and database) store it for us under contract."],
  ["Where it is stored", "On secure servers of our providers. Where data is kept outside Rwanda, we do so only as allowed by the National Cyber Security Authority (NCSA)."],
  ["How long", "As long as needed for your request, then up to the period the law requires for our records. You can ask us to delete it earlier."],
  ["Your rights", "You can ask to see, correct or delete your data, or withdraw your consent, at any time — contact us and we answer without charge."],
  ["What stays on your own device", "This website uses no advertising or tracking cookies, so there is no cookie banner. A few choices are kept only in your own browser, never sent to us: light or dark mode, language, currency, vibration on/off, your Dream Board, an unfinished journey plan (for 30 days), and — after you send us a form — your name, phone and email so the next form is filled for you. You can remove your details with the “Clear” link on any form, or clear this site's data in your browser settings."],
  ["Visitor statistics", "We count visits with Cloudflare Web Analytics, which does not use cookies and does not identify you."],
  ["If something goes wrong", "If your data is ever exposed, we inform the NCSA within 48 hours and tell you what happened and what to do."],
];

export default function Privacy() {
  return (
    <>
      <PageHero icon="shield" clay="privacy" eyebrow="Privacy" title="Your data, in plain words." intro="What we keep, why, and how to have it deleted." />
      <article className="haze mx-auto max-w-3xl space-y-8 px-5 pt-10">
        <p className="text-sm text-ink-3"><T>{"Version 0.9 · November 2026 · final review by our Data Protection Officer in progress"}</T></p>
        {parts.map(([h, t]) => (
          <section key={h} className="reveal"><h2 className="text-xl font-semibold tracking-tight"><T>{h}</T></h2><p className="mt-2 leading-relaxed text-ink-2"><T>{t}</T></p></section>
        ))}
        <section><h2 className="text-xl font-semibold tracking-tight"><T>{"Contact"}</T></h2><p className="mt-2 text-ink-2">Data Protection Officer: {company.emails[0] ?? "contact details to add"}.</p></section>
      </article>
    </>
  );
}
