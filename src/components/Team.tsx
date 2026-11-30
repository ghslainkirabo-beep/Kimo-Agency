import { team, type TeamMember, type TeamSocial } from "@/content/site";
import { T } from "@/i18n/client";
import { Icon } from "./Icon";
import { Mark } from "./Socials";
import { CopyButton } from "./CopyButton";

const socialLabel: Record<TeamSocial, string> = { instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok", x: "X" };
const pretty = (p: string) => p.replace(/^\+250(\d{3})(\d{3})(\d{3})$/, "+250 $1 $2 $3");

/** Photo frame: the person's photo when we have one; until then a calm silhouette (or their initials) on sky-to-ocean light. */
function Portrait({ m, className = "" }: { m: TeamMember; className?: string }) {
  return (
    <div className={`team-photo ${className}`}>
      {m.photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- local team photo
        <img src={m.photo} alt={m.name ?? m.role} loading="lazy" decoding="async" />
      ) : (
        <>
          <svg viewBox="0 0 120 120" aria-hidden className="team-silhouette">
            <circle cx="60" cy="46" r="21" />
            <path d="M18 120c3-25 20-40 42-40s39 15 42 40z" />
          </svg>
          {m.initials && <span className="team-initials" aria-hidden>{m.initials}</span>}
          <span className="team-photo-tag"><Icon name="spark" size={12} /> <T>Photo coming soon</T></span>
        </>
      )}
      <i className="team-dot" aria-hidden />
    </div>
  );
}

function Name({ m, size }: { m: TeamMember; size: string }) {
  return m.name
    ? <h3 className={`${size} font-bold leading-tight tracking-tight`}>{m.name}</h3>
    : <span aria-label="Name coming soon" className="skeleton mt-1 block h-6 w-48 max-w-full" />;
}

function Actions({ m }: { m: TeamMember }) {
  const ready = !!(m.phone || m.whatsapp || m.emails?.length);
  const cls = (on: boolean) => `team-action ${on ? "" : "is-soon"}`;
  return (
    <div className="grid grid-cols-3 gap-2">
      {m.phone ? <a href={`tel:${m.phone}`} className={cls(true)}><Icon name="phone" size={20} /><span><T>Call</T></span></a>
        : <span className={cls(false)} aria-disabled="true"><Icon name="phone" size={20} /><span><T>Call</T></span></span>}
      {m.whatsapp ? <a href={`https://wa.me/${m.whatsapp}`} target="_blank" rel="noopener noreferrer" className={cls(true)}><Mark id="whatsapp" /><span>WhatsApp</span></a>
        : <span className={cls(false)} aria-disabled="true"><Mark id="whatsapp" /><span>WhatsApp</span></span>}
      {m.emails?.[0] ? <a href={`mailto:${m.emails[0]}`} className={cls(true)}><Icon name="mail" size={20} /><span><T>Email</T></span></a>
        : <span className={cls(false)} aria-disabled="true"><Icon name="mail" size={20} /><span><T>Email</T></span></span>}
      {!ready && <span className="sr-only"><T>Contacts coming soon</T></span>}
    </div>
  );
}

function Details({ m }: { m: TeamMember }) {
  return (
    <>
      {(m.phone || m.emails?.length) ? (
        <ul className="mt-4 divide-y divide-line rounded-2xl border border-line bg-card/60 text-[15px]">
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
      ) : (
        <div aria-hidden className="mt-4 space-y-2.5 rounded-2xl border border-line bg-card/50 p-4">
          <span className="skeleton block h-3.5 w-3/4" /><span className="skeleton block h-3.5 w-2/3" /><span className="skeleton block h-3.5 w-1/2" />
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {(Object.keys(socialLabel) as TeamSocial[]).map((k) => {
          const href = m.socials?.[k];
          return href
            ? <a key={k} href={href} target="_blank" rel="noopener noreferrer" aria-label={socialLabel[k]} className="team-social"><Mark id={k} /></a>
            : <span key={k} aria-label={`${socialLabel[k]}, coming soon`} title={`${socialLabel[k]} — coming soon`} className="team-social is-soon"><Mark id={k} /></span>;
        })}
      </div>
      {m.sites && (
        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-ink-3"><T>Websites built</T></p>
          <div className="mt-2 flex flex-wrap gap-2">
            {m.sites.map((s) => <a key={s} href={`https://${s}`} target="_blank" rel="noopener noreferrer" className="team-site"><Icon name="globe" size={14} />{s}<Icon name="arrow" size={13} /></a>)}
          </div>
        </div>
      )}
    </>
  );
}

function Head({ m, big }: { m: TeamMember; big?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-[.16em] text-teal-ink"><T>{m.role}</T></p>
      <div className="mt-1.5"><Name m={m} size={big ? "text-[clamp(1.6rem,3vw,2.25rem)]" : "text-[clamp(1.3rem,2.4vw,1.6rem)]"} /></div>
      {m.about ? <p className="mt-2 text-[15px] text-ink-2"><T>{m.about}</T></p>
        : <span aria-hidden className="skeleton mt-3 block h-3.5 w-64 max-w-full" />}
      {m.extra && <p className="team-chip mt-3"><Icon name="spark" size={14} /> <T>{m.extra}</T></p>}
    </div>
  );
}

/** Team: CEO first and largest, then IT Lead and Manager, then everyone else at the same size. */
export function Team() {
  const lead = team.filter((m) => m.tier === "lead");
  const senior = team.filter((m) => m.tier === "senior");
  const staff = team.filter((m) => m.tier === "staff");
  return (
    <div className="space-y-4">
      {lead.map((m) => (
        <article key={m.role} className="team-card team-lead reveal grid gap-6 p-5 sm:p-7 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-9">
          <Portrait m={m} className="aspect-[4/5] md:aspect-auto md:min-h-[440px]" />
          <div className="flex min-w-0 flex-col justify-center">
            <Head m={m} big />
            <div className="mt-6"><Actions m={m} /></div>
            <Details m={m} />
            {!m.name && <p className="mt-4 text-xs text-ink-3"><T>Profile coming soon</T></p>}
          </div>
        </article>
      ))}

      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
        {senior.map((m, i) => (
          <article key={m.role} className="team-card reveal flex min-w-0 flex-col p-5 sm:p-6" style={{ transitionDelay: `${i * 90}ms` }}>
            <Portrait m={m} className="aspect-[16/11]" />
            <div className="mt-5"><Head m={m} /></div>
            <div className="mt-5"><Actions m={m} /></div>
            <Details m={m} />
          </article>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {staff.map((m, i) => (
          <article key={m.role} className="team-card reveal min-w-0 p-4 sm:p-5" style={{ transitionDelay: `${i * 90}ms` }}>
            <Portrait m={m} className="aspect-square" />
            <div className="mt-4"><Head m={m} /></div>
            <p className="mt-3 text-xs text-ink-3"><T>Profile coming soon</T></p>
          </article>
        ))}
      </div>
    </div>
  );
}
