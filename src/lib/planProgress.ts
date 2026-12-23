// Plan request progress shared by the portal, /track and staff.
// Steps: Received → Contacted → In progress → Plan sent → result (Served | Not served).
// Each step carries the time saved by the database trigger.

export type PlanStatus = "new" | "contacted" | "in-progress" | "offer" | "served" | "not-served" | "closed";

export type PlanTimes = {
  status: PlanStatus | string;
  created_at?: string | null;
  contacted_at?: string | null;
  in_progress_at?: string | null;
  offer_at?: string | null;
  served_at?: string | null;
  not_served_at?: string | null;
  closed_at?: string | null;
};

export type PlanStep = { key: string; label: string; at: string | null; done: boolean; now: boolean };

/** Staff status choices, in order. "closed" is kept separately: it means the client closed the request. */
export const PLAN_STATUSES: { id: PlanStatus; label: string; client: string }[] = [
  { id: "new", label: "New", client: "Received" },
  { id: "contacted", label: "Contacted", client: "Contacted" },
  { id: "in-progress", label: "In progress", client: "In progress" },
  { id: "offer", label: "Plan sent", client: "Plan sent" },
  { id: "served", label: "Served", client: "Served" },
  { id: "not-served", label: "Not served", client: "Not served" },
];

export const planStatusLabel = (s: string) =>
  PLAN_STATUSES.find((x) => x.id === s)?.label ?? (s === "closed" ? "Closed by the client" : s);

export const planStatusClientLabel = (s: string) =>
  PLAN_STATUSES.find((x) => x.id === s)?.client ?? (s === "closed" ? "Closed" : s);

export const planStatusTone = (s: string): "good" | "work" | "need" | "idle" =>
  s === "served" ? "good" : s === "not-served" || s === "closed" ? "idle" : "work";

export const planIsFinal = (s: string) => s === "served" || s === "not-served" || s === "closed";

/** 5-step progress with the saved time of each step and the final result when it exists. */
export function planProgress(r: PlanTimes) {
  const status = r.status;
  const lastLabel = status === "served" ? "Served" : status === "not-served" ? "Not served" : status === "closed" ? "Closed" : "Result";
  const lastAt = status === "served" ? r.served_at ?? null : status === "not-served" ? r.not_served_at ?? null : status === "closed" ? r.closed_at ?? null : null;
  const raw: { key: string; label: string; at: string | null }[] = [
    { key: "received", label: "Received", at: r.created_at ?? null },
    { key: "contacted", label: "Contacted", at: r.contacted_at ?? null },
    { key: "in-progress", label: "In progress", at: r.in_progress_at ?? null },
    { key: "offer", label: "Plan sent", at: r.offer_at ?? null },
    { key: "result", label: lastLabel, at: lastAt },
  ];
  const done = raw.map((s, i) => (i === 0 ? true : !!s.at));
  const current = Math.max(0, ...done.map((d, i) => (d ? i : -1)));
  const final: "served" | "not-served" | "closed" | null =
    status === "served" ? "served" : status === "not-served" ? "not-served" : status === "closed" ? "closed" : null;
  const steps: PlanStep[] = raw.map((s, i) => ({ ...s, done: done[i], now: done[i] && i === current }));
  return { steps, current, final, status };
}

const dayFmt = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });
const dayTimeFmt = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Short date for a step, for example "23 Dec". */
export const planTime = (iso: string | null | undefined, withTime = false) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return withTime ? dayTimeFmt.format(d) : dayFmt.format(d);
};
