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

export type Client = {
  id: number; kind: "customer" | "employer" | "partner"; name: string; org: string | null; phone: string | null; email: string | null;
  country_code: string | null; city: string | null; region: "rwanda" | "abroad"; owner: string | null; tags: string[]; note: string | null;
  consent_at: string | null; consent_source: string | null; enquiry_id: number | null; archived: boolean; erased_at: string | null;
  created_at: string; created_by: string | null; updated_at: string;
};
export type Case = {
  id: number; client_id: number; service: string; region: "rwanda" | "abroad"; destination: string | null; title: string | null;
  stage: number; status: "open" | "paused" | "done" | "lost"; assigned_to: string | null; due_on: string | null;
  created_at: string; created_by: string | null; updated_at: string; closed_at: string | null;
};
export type Note = { id: number; client_id: number; case_id: number | null; kind: string; body: string; at: string; by: string | null };
export type Doc = { id: number; case_id: number; name: string; status: "needed" | "seen" | "verified" | "expired" | "not-needed"; expires_on: string | null; by: string | null; updated_at: string };
export type Task = { id: number; title: string; due_at: string; client_id: number | null; case_id: number | null; assigned_to: string | null; done_at: string | null; done_by: string | null; created_by: string | null; created_at: string };
export type DataRequest = { id: number; client_id: number | null; name: string; contact: string | null; kind: "access" | "correct" | "erase" | "stop-contact"; detail: string | null; status: "open" | "done" | "refused"; received_at: string; due_at: string; handled_by: string | null; handled_at: string | null; response: string | null };

export type StaffData = {
  me: Staff | null; enquiries: Enquiry[]; jobs: Job[]; reviews: Review[]; profiles: Profile[]; team: Staff[]; activity: Activity[];
  clients: Client[]; cases: Case[]; notes: Note[]; docs: Doc[]; tasks: Task[]; requests: DataRequest[];
  /** false until the client-care tables exist in the database */
  crm: boolean;
};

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
    const [cl, cs, nt, dc, tk, rq] = await Promise.all([
      db.from("clients").select("*").order("updated_at", { ascending: false }).limit(2000),
      db.from("cases").select("*").order("updated_at", { ascending: false }).limit(2000),
      db.from("case_notes").select("*").order("at", { ascending: false }).limit(3000),
      db.from("case_docs").select("*").limit(5000),
      db.from("tasks").select("*").order("due_at").limit(2000),
      db.from("data_requests").select("*").order("received_at", { ascending: false }).limit(500),
    ]);
    const teamRows = (team.data as Staff[]) ?? [];
    setData({
      me: teamRows.find((s) => s.user_id === userId) ?? null, team: teamRows,
      enquiries: (enq.data as Enquiry[]) ?? [], jobs: (jobs.data as Job[]) ?? [], reviews: (rev.data as Review[]) ?? [],
      profiles: (prof.data as Profile[]) ?? [], activity: (act.data as Activity[]) ?? [],
      clients: (cl.data as Client[]) ?? [], cases: (cs.data as Case[]) ?? [], notes: (nt.data as Note[]) ?? [],
      docs: (dc.data as Doc[]) ?? [], tasks: (tk.data as Task[]) ?? [], requests: (rq.data as DataRequest[]) ?? [],
      crm: !cl.error,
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
