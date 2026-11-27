import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { ToAdd } from "@/components/Footer";
import { Icon } from "@/components/Icon";
import { PageHero } from "@/components/ui";
import { company } from "@/content/site";

export const metadata: Metadata = { title: "Contact", description: "Visit our office in Kigali, call, WhatsApp or write to KIMO SAFARIS." };

export default function Contact() {
  const rows = [
    { icon: "pin", label: "Office", value: company.address ?? <>Kigali, Rwanda <ToAdd label="Full address to add" /></> },
    { icon: "phone", label: "Phone", value: company.phone ? <a href={`tel:${company.phone}`}>{company.phone}</a> : <ToAdd /> },
    { icon: "chat", label: "WhatsApp", value: company.whatsapp ? <a href={`https://wa.me/${company.whatsapp}`}>Chat now</a> : <ToAdd /> },
    { icon: "mail", label: "Email", value: company.email ? <a href={`mailto:${company.email}`}>{company.email}</a> : <ToAdd /> },
    { icon: "clock", label: "Opening hours", value: company.hours ?? <ToAdd /> },
  ];
  return (
    <>
      <PageHero icon="chat" eyebrow="Contact" title="Come in, call, or write." intro="A real person answers. Bring your passport and diplomas when you visit — we'll tell you what else to bring." />
      <section className="mx-auto grid max-w-6xl gap-6 px-5 pt-10 lg:grid-cols-[1fr_1.3fr]">
        <ul className="card divide-y divide-line self-start">
          {rows.map((r) => (
            <li key={r.label} className="flex items-center gap-4 p-5">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-bg-2 text-teal-ink"><Icon name={r.icon} size={20} /></span>
              <div><p className="text-sm text-ink-3">{r.label}</p><div className="font-medium">{r.value}</div></div>
            </li>
          ))}
        </ul>
        <ContactForm />
      </section>
    </>
  );
}
