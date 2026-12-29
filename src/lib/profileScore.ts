import { evaluateProfile } from "./profileRules";

/** Profile completeness score for a jobseeker account.
 *  Only values that pass the strict profile rules add points. The total is 0 to 100. */
export type ProfileScore = {
  score: number;
  band: "red" | "purple" | "navy" | "creamy" | "green";
  color: string;
  label: string;
};

export function computeProfileScore(p: Record<string, unknown> | null | undefined): ProfileScore {
  const r = evaluateProfile(p);
  return { score: r.score, band: r.band, color: r.color, label: r.label };
}
