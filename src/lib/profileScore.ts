/** Profile completeness score for a jobseeker account.
 *  Each filled field adds its weight. The total is 0 to 100. */
export type ProfileScore = {
  score: number;
  band: "red" | "purple" | "navy" | "creamy" | "green";
  color: string;
  label: string;
};

export function computeProfileScore(p: Record<string, unknown> | null | undefined): ProfileScore {
  if (!p) return { score: 0, band: "red", color: "#dc2626", label: "0%" };
  let s = 0;
  const has = (v: unknown) => {
    if (v == null) return false;
    if (typeof v === "string") return v.trim().length > 0;
    if (Array.isArray(v)) return v.length > 0;
    return true;
  };
  if (has(p.full_name)) s += 10;
  if (has(p.phone)) s += 10;
  if (has(p.field)) s += 8;
  if (has(p.countries)) s += 8;
  if (has(p.languages)) s += 8;
  if (has(p.education)) s += 8;
  if (has(p.experience)) s += 8;
  if (has(p.available)) s += 8;
  if (has(p.about) && String(p.about).trim().length >= 20) s += 10;
  if (has(p.goals)) s += 10;
  if (has(p.avatar_url)) s += 5;
  if (has(p.consent_at)) s += 7;
  const score = Math.min(100, s);
  let band: ProfileScore["band"];
  let color: string;
  if (score < 50) { band = "red"; color = "#dc2626"; }
  else if (score < 65) { band = "purple"; color = "#7c3aed"; }
  else if (score < 75) { band = "navy"; color = "#03203D"; }
  else if (score < 85) { band = "creamy"; color = "#7aa8c7"; }
  else { band = "green"; color = "#16a34a"; }
  return { score, band, color, label: `${score}%` };
}