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

/** Category, employment type, workplace and fixed applicants, as small flags on the card. */
export function JobFlags({ category, meta }: { category?: string | null; meta: JobMeta }) {
  if (!category && !meta.employment.length && !meta.workplace && !meta.fixedApplicants) return null;
  return (
    <div className="jb-flags">
      {category && <span className="jb-flag jb-flag-cat">{category}</span>}
      {meta.employment.map((e) => <span key={e} className="jb-flag jb-flag-type"><Icon name="work" size={11} />{e}</span>)}
      {meta.workplace && <span className="jb-flag jb-flag-place"><Icon name="pin" size={11} />{meta.workplace}</span>}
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
