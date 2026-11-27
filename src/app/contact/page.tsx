import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { Icon } from "@/components/Icon";
import { PageHero } from "@/components/ui";
import { Socials } from "@/components/Socials";
import { company } from "@/content/site";

export const metadata: Metadata = {
  alternates: { canonical: "/contact" }, title: "Contact", description: "Visit our office in Kigali, call, WhatsApp or write to KIMO Travel Agency." };

export default function Contact() {
  const address = company.address ?? "Kigali, Rwanda";
  // Only real channels are listed; a channel appears the day its detail is filled in site.ts.
  const rows = [
    { icon: "pin", label: "Office", value: <span className="flex flex-col">{address}<a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Prince House Remera Kigali`)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 py-1 text-sm font-semibold text-teal-ink hover:underline">Directions <Icon name="arrow" size={14} /></a></span> },
    company.phone && { icon: "phone", label: "Phone", value: <a href={`tel:${company.phone}`}>{company.phone}</a> },
    company.whatsapp && { icon: "chat", label: "WhatsApp", value: <a href={`https://wa.me/${company.whatsapp}`}>Chat now</a> },
    company.emails.length > 0 && { icon: "mail", label: company.emails.length > 1 ? "Emails" : "Email", value: <span className="flex flex-col">{company.emails.map((e) => <a key={e} href={`mailto:${e}`} className="py-1 hover:underline">{e}</a>)}</span> },
    company.hours && { icon: "clock", label: "Opening hours", value: company.hours },
    { icon: "spark", label: "Fastest answer", value: <span>Send the form — an advisor writes back with a clear next step.</span> },
  ].filter(Boolean) as { icon: string; label: string; value: React.ReactNode }[];
  return (
    <>
      <PageHero icon="chat" eyebrow="Contact" title="Come in, call, or write." intro="A real person answers. Bring your passport and diplomas when you visit — we'll tell you what else to bring." />
      <section className="mx-auto grid max-w-6xl gap-6 px-5 pt-10 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-6 self-start">
        <ul className="card divide-y divide-line">
          {rows.map((r) => (
            <li key={r.label} className="flex items-center gap-4 p-5">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-bg-2 text-teal-ink"><Icon name={r.icon} size={20} /></span>
              <div><p className="text-sm text-ink-3">{r.label}</p><div className="font-medium">{r.value}</div></div>
            </li>
          ))}
        </ul>
          <div className="card p-5">
            <p className="mb-3 text-sm text-ink-3">Follow us</p>
            <Socials labels />
          </div>
        </div>
        <ContactForm />
      </section>
    </>
  );
}
