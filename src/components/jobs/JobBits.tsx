"use client";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import type { JobGender, JobMeta } from "@/lib/jobDetails";

/** Small coloured icon under the card: pink for women only, blue for men only, green for everyone. */
export function GenderBadge({ kind }: { kind: JobGender }) {
  const tx = useT();
  const label = kind === "female" ? tx("For female applicants only") : kind === "male" ? tx("For male applicants only") : tx("Open to all applicants");
  return (
    <span className={`jb-sex jb-sex-${kind}`} role="img" aria-label={label} title={label}>
      {kind === "everyone" ? <Icon name="users" size={13} strokeWidth={2} /> : (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          {kind === "female"
            ? <><circle cx="12" cy="8.5" r="4.5" /><path d="M12 13v8M8.5 17.5h7" /></>
            : <><circle cx="10" cy="14" r="4.5" /><path d="M13.4 10.6 20 4M15 4h5v5" /></>}
        </svg>
      )}
    </span>
  );
}

/** Category, employment type, workplace, experience, place and fixed applicants, as small flags on the card. */
export function JobFlags({ category, meta }: { category?: string | null; meta: JobMeta }) {
  const place = [meta.sector, meta.district].filter(Boolean).join(", ");
  if (!category && !meta.employment.length && !meta.workplace && !meta.fixedApplicants && !meta.experience && !place) return null;
  return (
    <div className="jb-flags">
      {category && <span className="jb-flag jb-flag-cat">{category}</span>}
      {meta.employment.map((e) => <span key={e} className="jb-flag jb-flag-type"><Icon name="work" size={11} />{e}</span>)}
      {meta.workplace && <span className="jb-flag jb-flag-place"><Icon name="pin" size={11} />{meta.workplace}</span>}
      {meta.experience && <span className="jb-flag jb-flag-exp"><Icon name="clock" size={11} /><T vars={{ x: meta.experience }}>{"Experience: {x}"}</T></span>}
      {place && <span className="jb-flag jb-flag-loc"><Icon name="pin" size={11} />{place}</span>}
      {meta.fixedApplicants ? <span className="jb-flag jb-flag-apps"><Icon name="users" size={11} /><T vars={{ n: meta.fixedApplicants }}>{"Fixed applicants: {n}"}</T></span> : null}
    </div>
  );
}

/** Benefits as small green flags on the card. */
export function BenefitFlags({ benefits }: { benefits: string[] }) {
  if (!benefits.length) return null;
  return (
    <div className="jb-benefits">
      {benefits.map((b) => <span key={b} className="jb-benefit"><Icon name="check" size={11} strokeWidth={2.6} />{b}</span>)}
    </div>
  );
}

/** Documents the job asks for. Mandatory ones are highlighted and marked with a star. */
export function DocFlags({ documents, mandatory }: { documents: string[]; mandatory: string[] }) {
  const all = Array.from(new Set([...documents, ...mandatory]));
  if (!all.length) return null;
  return (
    <div className="jb-docs">
      <span className="jb-docs-label"><Icon name="doc" size={11} /><T>{"Documents needed"}</T>:</span>
      {all.map((d) => (
        <span key={d} className={`jb-doc${mandatory.includes(d) ? " jb-doc-req" : ""}`}>
          {d}{mandatory.includes(d) ? " *" : ""}
        </span>
      ))}
    </div>
  );
}
