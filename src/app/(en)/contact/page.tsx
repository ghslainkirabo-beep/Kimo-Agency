import { T } from "@/i18n/client";
import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { Icon } from "@/components/Icon";
import { PageHero, Section } from "@/components/ui";
import { Team } from "@/components/Team";
import { CopyButton } from "@/components/CopyButton";
import { Socials } from "@/components/Socials";
import { company, google } from "@/content/site";

export const metadata: Metadata = {
  alternates: { canonical: "/contact", languages: languages("/contact") }, openGraph: { url: "/contact", images: ["/opengraph-image"] }, title: "Contact KIMO — Kigali office", description: "Visit our office in Kigali, call, WhatsApp or write to KIMO Travel Agency." };

export default function Contact() {
  const address = company.address ?? "Kigali, Rwanda";
  // Only real channels are listed; a channel appears the day its detail is filled in site.ts.
  const rows = [
    { icon: "pin", label: "Office", value: <span className="flex flex-col"><T>{address}</T><span className="flex flex-wrap gap-x-4"><a href={google.maps} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 py-1 text-sm font-semibold text-teal-ink hover:underline"><T>{"Directions"}</T> <Icon name="arrow" size={14} /></a><a href={google.review} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 py-1 text-sm font-semibold text-teal-ink hover:underline"><T>{"Review us on Google"}</T> <Icon name="arrow" size={14} /></a></span></span> },
    company.phone && { icon: "phone", label: "Phone", value: <span className="flex items-center gap-1"><a href={`tel:${company.phone}`} className="inline-block py-1"><T>{company.phone}</T></a><CopyButton text={company.phone} label="Copy phone number" /></span> },
    company.whatsapp && { icon: "chat", label: "WhatsApp", value: <a href={`https://wa.me/${company.whatsapp}`} className="inline-block py-1"><T>{"Chat now"}</T></a> },
    company.emails.length > 0 && { icon: "mail", label: company.emails.length > 1 ? "Emails" : "Email", value: <span className="flex flex-col">{company.emails.map((e) => <span key={e} className="flex items-center gap-1"><a href={`mailto:${e}`} className="min-w-0 break-all py-1 hover:underline"><T>{e}</T></a><CopyButton text={e} label="Copy email" /></span>)}</span> },
    company.hours && { icon: "clock", label: "Opening hours", value: company.hours },
    { icon: "spark", label: "Fastest answer", value: <span><T>{"Send the form — an advisor writes back with a clear next step."}</T></span> },
  ].filter(Boolean) as { icon: string; label: string; value: React.ReactNode }[];
  return (
    <>
      <PageHero photo="kigali" icon="chat" eyebrow="Contact" title="Come in, call, or write." intro="A real person answers. Bring your passport and diplomas when you visit — we'll tell you what else to bring." />
      <section className="mx-auto grid max-w-6xl gap-6 px-5 pt-10 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-6 self-start">
        <ul className="card divide-y divide-line">
          {rows.map((r) => (
            <li key={r.label} className="flex items-center gap-4 p-5">
              <span className="clay-tile size-11 shrink-0 text-teal-ink"><Icon name={r.icon} size={20} /></span>
              <div className="min-w-0"><p className="text-sm text-ink-3"><T>{r.label}</T></p><div className="font-medium"><T>{r.value}</T></div></div>
            </li>
          ))}
        </ul>
          <div className="card p-5">
            <p className="mb-3 text-sm text-ink-3"><T>{"Follow us"}</T></p>
            <Socials labels />
          </div>
        </div>
        <ContactForm />
      </section>
      <Section id="team" eyebrow="Our team" title="The people behind your plan." intro="Real people in Kigali who answer, check and follow your file. Photos and more profiles are on the way.">
        <Team />
      </Section>
    </>
  );
}
