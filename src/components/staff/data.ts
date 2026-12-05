"use client";
import { useCallback, useEffect, useState } from "react";
import { supa } from "@/lib/supabase";
import type { Job } from "@/lib/jobs";

export type Enquiry = {
  id: number; ref: string | null; kind: string; purpose: string | null; destination: string | null; travel_month: string | null;
  name: string; phone: string | null; email: string | null; contact_via: string | null; message: string | null; details: Record<string, unknown> | null;
  status: "new" | "contacted" | "in-progress" | "closed"; created_at: string; assigned_to: string | null; note: string | null; updated_at: string | null;
};
export type Review = { id: number; name: string; country: string | null; service: string; rating: number; body: string; status: "pending" | "approved" | "rejected"; created_at: string; topic: string | null };
export type Profile = { user_id: string; full_name: string | null; phone: string | null; field: string | null; goals: string[] | null; countries: string[] | null; languages: string[] | null; education: string | null; experience: string | null; available: string | null; created_at: string };
export type Staff = { user_id: string; full_name: string; role: string; active: boolean };
export type Activity = { id: number; at: string; actor: string | null; action: string; target: string | null; detail: string | null };

export type StaffData = { me: Staff | null; enquiries: Enquiry[]; jobs: Job[]; reviews: Review[]; profiles: Profile[]; team: Staff[]; activity: Activity[] };

/** Everything the dashboard shows, read with the signed-in staff member's own rights (row-level security decides). */
export function useStaffData(userId: string | undefined) {
  const [data, setData] = useState<StaffData | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "not-staff" | "error">("loading");
  const load = useCallback(async () => {
    if (!userId) return;
    const db = supa();
    const { data: ok, error } = await db.rpc("is_staff");
    if (error) { setState("error"); return; }
    if (!ok) { setState("not-staff"); return; }
    const [team, enq, jobs, rev, prof, act] = await Promise.all([
      db.from("staff").select("user_id, full_name, role, active").order("full_name"),
      db.from("enquiries").select("*").order("created_at", { ascending: false }).limit(1000),
      db.from("jobs").select("*").order("created_at", { ascending: false }).limit(500),
      db.from("reviews").select("id, name, country, service, rating, body, status, created_at, topic").order("created_at", { ascending: false }).limit(300),
      db.from("jobseeker_profiles").select("user_id, full_name, phone, field, goals, countries, languages, education, experience, available, created_at").order("created_at", { ascending: false }).limit(500),
      db.from("activity").select("*").order("at", { ascending: false }).limit(200),
    ]);
    const teamRows = (team.data as Staff[]) ?? [];
    setData({
      me: teamRows.find((s) => s.user_id === userId) ?? null, team: teamRows,
      enquiries: (enq.data as Enquiry[]) ?? [], jobs: (jobs.data as Job[]) ?? [], reviews: (rev.data as Review[]) ?? [],
      profiles: (prof.data as Profile[]) ?? [], activity: (act.data as Activity[]) ?? [],
    });
    setState("ok");
  }, [userId]);
  useEffect(() => { load(); }, [load]);
  return { data, state, reload: load };
}

export const DAY = 864e5;
export const ago = (iso: string, now = Date.now()) => {
  const m = Math.max(0, Math.round((now - +new Date(iso)) / 6e4));
  if (m < 60) return `${m} min`; const h = Math.round(m / 60); if (h < 48) return `${h} h`; return `${Math.round(h / 24)} days`;
};
export const PURPOSE: Record<string, string> = { study: "Study", work: "Work", visit: "Visit", travel: "Travel", live: "Live", flight: "Flight", contact: "General question", plan: "Journey plan", review: "Review", fare: "Flight fare", tour: "Rwanda trip" };
export const STATUS: { id: Enquiry["status"]; label: string }[] = [
  { id: "new", label: "New" }, { id: "contacted", label: "Contacted" }, { id: "in-progress", label: "In progress" }, { id: "closed", label: "Closed" },
];

export function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  const esc = (v: unknown) => { const s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [keys.join(","), ...rows.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\n");
}
