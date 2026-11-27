import { Link, T } from "@/i18n/client";
import { memberships, offers } from "@/content/site";
import { Icon } from "./Icon";

/** Real accreditations and current offers. Renders nothing until they exist. */
export function TrustStrip() {
  if (!memberships.length && !offers.length) return null;
  return (
    <section className="mx-auto max-w-6xl space-y-6 px-5 pt-16">
      {offers.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {offers.map((o) => (
            <Link key={o.title} href={o.href} className="reveal flex items-center justify-between gap-4 rounded-[var(--radius)] bg-[color-mix(in_oklch,var(--gold)_16%,var(--card))] p-6 transition hover:-translate-y-1">
              <div><p className="eyebrow !text-gold-ink">Offer{o.until ? ` · until ${o.until}` : ""}</p><p className="mt-1 text-lg font-semibold"><T>{o.title}</T></p><p className="text-[15px] text-ink-2"><T>{o.text}</T></p></div>
              <Icon name="arrow" />
            </Link>
          ))}
        </div>
      )}
      {memberships.length > 0 && (
        <ul className="flex flex-wrap items-center justify-center gap-3">
          {memberships.map((m) => (
            <li key={m.name} className="chip !px-4 !py-2 !text-sm"><Icon name="shield" size={16} className="text-teal-ink" /> <b><T>{m.name}</T></b> <T>{m.detail}</T></li>
          ))}
        </ul>
      )}
    </section>
  );
}
