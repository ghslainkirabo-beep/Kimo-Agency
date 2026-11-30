import { team, teamSeatsToFill, type TeamSocial } from "@/content/site";
import { T } from "@/i18n/client";
import { Icon } from "./Icon";
import { Mark } from "./Socials";
import { CopyButton } from "./CopyButton";

const socialLabel: Record<TeamSocial, string> = { instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok", x: "X" };
const pretty = (p: string) => p.replace(/^\+250(\d{3})(\d{3})(\d{3})$/, "+250 $1 $2 $3");

/** Team: glass profile cards. No photos yet, so each person gets a monogram; unknown details stay as calm placeholders. */
export function Team() {
  return (
    <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
      {team.map((m) => (
        <article key={m.name} className="team-card reveal relative overflow-hidden p-6 sm:p-8 lg:row-span-3">
          <div className="flex items-start gap-5">
            <div className="team-mono" aria-hidden>
              <span>{m.initials}</span>
              <i />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[.16em] text-teal-ink"><T>{m.role}</T></p>
              <h3 className="mt-1 text-[clamp(1.35rem,2.6vw,1.75rem)] font-bold leading-tight tracking-tight">{m.name}</h3>
              <p className="mt-2 text-[15px] text-ink-2"><T>{m.about}</T></p>
              {m.extra && <p className="team-chip mt-3"><Icon name="spark" size={14} /> <T>{m.extra}</T></p>}
            </div>
          </div>

          <div className="mt-7 grid grid-cols-3 gap-2">
            {m.phone && (
              <a href={`tel:${m.phone}`} className="team-action"><Icon name="phone" size={20} /><span><T>Call</T></span></a>
            )}
            {m.whatsapp && (
              <a href={`https://wa.me/${m.whatsapp}`} target="_blank" rel="noopener noreferrer" className="team-action"><Mark id="whatsapp" /><span>WhatsApp</span></a>
            )}
            {m.emails?.[0] && (
              <a href={`mailto:${m.emails[0]}`} className="team-action"><Icon name="mail" size={20} /><span><T>Email</T></span></a>
            )}
          </div>

          <ul className="mt-5 divide-y divide-line rounded-2xl border border-line bg-card/60 text-[15px]">
            {m.phone && (
              <li className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="flex min-w-0 items-center gap-3"><Icon name="phone" size={16} /><span className="tabular-nums">{pretty(m.phone)}</span></span>
                <CopyButton text={m.phone} />
              </li>
            )}
            {m.emails?.map((e) => (
              <li key={e} className="flex items-center justify-between gap-3 px-4 py-3">
                <a href={`mailto:${e}`} className="flex min-w-0 items-center gap-3 hover:underline"><Icon name="mail" size={16} /><span className="truncate">{e}</span></a>
                <CopyButton text={e} />
              </li>
            ))}
          </ul>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {(Object.keys(m.socials) as TeamSocial[]).map((k) => {
              const href = m.socials[k];
              return href ? (
                <a key={k} href={href} target="_blank" rel="noopener noreferrer" aria-label={socialLabel[k]} className="team-social"><Mark id={k} /></a>
              ) : (
                <span key={k} aria-label={`${socialLabel[k]}, coming soon`} title={`${socialLabel[k]} — coming soon`} className="team-social is-soon"><Mark id={k} /></span>
              );
            })}
            <span className="ml-1 text-xs text-ink-3"><T>Social links coming soon</T></span>
          </div>

          {m.sites && (
            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-[.16em] text-ink-3"><T>Websites built</T></p>
              <div className="mt-2 flex flex-wrap gap-2">
                {m.sites.map((s) => (
                  <a key={s} href={`https://${s}`} target="_blank" rel="noopener noreferrer" className="team-site"><Icon name="globe" size={14} />{s}<Icon name="arrow" size={13} /></a>
                ))}
              </div>
            </div>
          )}
        </article>
      ))}

      {Array.from({ length: teamSeatsToFill }).map((_, i) => (
        <article key={i} className="team-card team-seat reveal flex items-center gap-4 p-5" aria-label="Team profile coming soon" style={{ transitionDelay: `${(i + 1) * 90}ms` }}>
          <div className="team-mono is-empty" aria-hidden><Icon name="users" size={26} /></div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[.16em] text-ink-3"><T>Team member</T></p>
            <span aria-hidden className="skeleton mt-2 block h-4 w-40 max-w-full" />
            <span aria-hidden className="skeleton mt-2 block h-3 w-28 max-w-full" />
            <p className="mt-2 text-xs text-ink-3"><T>Profile coming soon</T></p>
          </div>
        </article>
      ))}
    </div>
  );
}
