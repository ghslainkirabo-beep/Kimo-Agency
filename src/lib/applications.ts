"use client";
import { useEffect, useRef, useState } from "react";
import { supa, useAccount } from "@/lib/supabase";

// Applications a jobseeker makes from inside the account.
// The Supabase "applications" table is the truth, so the list follows the person on every device.
// This device also keeps a fast copy, kept under the signed-in person's own id so two people
// who share a computer never see each other's applications. Work done without a connection is
// sent to Supabase when the connection returns. Nobody can read another person's rows (row security).
export type AppKind = "job-rw" | "job-abroad" | "study-abroad" | "live-abroad";
export type AppStatus = "submitted" | "contacted" | "in_progress" | "offer" | "served" | "rejected" | "not_served" | "withdrawn";

/** The stages a job application goes through. Each stage has a label, a color, and a progress percentage. */
export const APP_STATUS: { id: string; label: string; dot: string; color: string }[] = [
  { id: "submitted", label: "Submitted", dot: "new", color: "blue" },
  { id: "contacted", label: "Contacted", dot: "contacted", color: "teal" },
  { id: "in_progress", label: "In progress", dot: "in-progress", color: "violet" },
  { id: "offer", label: "Offer sent", dot: "contacted", color: "green" },
  { id: "served", label: "Served", dot: "contacted", color: "green" },
  { id: "rejected", label: "Closed", dot: "closed", color: "gray" },
  { id: "not_served", label: "Not served", dot: "closed", color: "gray" },
  { id: "withdrawn", label: "Withdrawn by the person", dot: "closed", color: "gray" },
];

/** Staff move an application forward; the person sees the same words in "My applications". */
export const APP_STATUS_TEXT: Record<AppStatus, string> = {
  submitted: "Submitted", contacted: "KIMO contacted you", in_progress: "In progress", offer: "Offer sent",   served: "Served", rejected: "Closed", not_served: "Not served", withdrawn: "Withdrawn",
};
export const APP_OPEN: AppStatus[] = ["submitted", "contacted", "in_progress", "offer", "served"];
export type Application = {
  id: string;
  kind: AppKind;
  ref: string; // the job id, so the same job is never applied for twice
  title: string;
  employer: string;
  countryCode: string;
  city?: string | null;
  salary?: string | null;
  deadline?: string | null;
  url?: string | null;
  coverLetter?: string | null;
  appliedAt: string;
  status: AppStatus;
};

const KEY = "kimo-applications";
const PENDING_KEY = "kimo-applications-pending";
const EVT = "kimo-applications-change";
const keyFor = (uid: string) => `${KEY}:${uid}`;
const pendingKeyFor = (uid: string) => `${PENDING_KEY}:${uid}`;

type Row = {
  id: string; kind: AppKind; ref: string; title: string; employer: string; country_code: string;
  city: string | null; salary: string | null; deadline: string | null; url: string | null; cover_letter?: string | null;
  status: AppStatus; applied_at: string;
};
type Pending = { op: "add"; app: Application } | { op: "status"; id: string; status: AppStatus } | { op: "remove"; id: string };

const toApp = (r: Row): Application => ({
  id: r.id, kind: r.kind, ref: r.ref, title: r.title, employer: r.employer, countryCode: r.country_code,
  city: r.city, salary: r.salary, deadline: r.deadline, url: r.url, coverLetter: r.cover_letter ?? null, appliedAt: r.applied_at, status: r.status,
});
const toRow = (a: Application, userId: string) => ({
  user_id: userId, kind: a.kind, ref: a.ref.slice(0, 80), title: a.title.slice(0, 160), employer: a.employer.slice(0, 160),
  country_code: a.countryCode.slice(0, 3), city: a.city?.slice(0, 80) || null, salary: a.salary?.slice(0, 80) || null,
  deadline: a.deadline || null, url: a.url?.slice(0, 500) || null, cover_letter: a.coverLetter?.slice(0, 4000) || null, status: a.status, applied_at: a.appliedAt,
});

function readLocal(uid: string): Application[] {
  try {
    const v = JSON.parse(localStorage.getItem(keyFor(uid)) || "[]");
    return Array.isArray(v) ? (v as Application[]) : [];
  } catch { return []; }
}
function writeLocal(uid: string, items: Application[]) {
  try { localStorage.setItem(keyFor(uid), JSON.stringify(items)); } catch {}
  window.dispatchEvent(new Event(EVT));
}
function readPending(uid: string): Pending[] {
  try {
    const v = JSON.parse(localStorage.getItem(pendingKeyFor(uid)) || "[]");
    return Array.isArray(v) ? (v as Pending[]) : [];
  } catch { return []; }
}
function writePending(uid: string, list: Pending[]) {
  try { localStorage.setItem(pendingKeyFor(uid), JSON.stringify(list)); } catch {}
}
function queuePending(uid: string, p: Pending) { writePending(uid, [...readPending(uid).filter((x) => !(x.op === "status" && p.op === "status" && x.id === p.id)), p]); }

async function flushPending(userId: string) {
  let list = readPending(userId);
  let i = 0;
  for (; i < list.length; i++) {
    const p = list[i];
    try {
      const db = supa();
      if (p.op === "add") {
        const { data, error } = await db
          .from("applications")
          .upsert(toRow(p.app, userId), { onConflict: "user_id,ref" })
          .select()
          .single();
        if (error) throw error;
        if (data) {
          const saved = toApp(data as Row);
          const oldId = p.app.id;
          // Swap any local-* id in local cache and remaining queued ops to the real server UUID.
          if (oldId !== saved.id) {
            const cur = readLocal(userId);
            const hasOld = cur.some((x) => x.id === oldId || x.ref === saved.ref);
            writeLocal(
              userId,
              hasOld ? cur.map((x) => (x.id === oldId || x.ref === saved.ref ? saved : x)) : [saved, ...cur],
            );
            list = list.map((q, idx) =>
              idx > i && q.op !== "add" && q.id === oldId ? { ...q, id: saved.id } : q,
            );
          }
        }
      }
      if (p.op === "status") {
        const { error } = await db.from("applications").update({ status: p.status }).eq("id", p.id).eq("user_id", userId);
        if (error) throw error;
      }
      if (p.op === "remove") {
        const { error } = await db.from("applications").delete().eq("id", p.id).eq("user_id", userId);
        if (error) throw error;
      }
    } catch { break; }
  }
  // Keep any remaining ops that failed or were queued while flushing was running.
  if (i > 0) {
    const remaining = list.slice(i);
    const latest = readPending(userId);
    const addedWhileFlushing = latest.slice(list.length);
    writePending(userId, [...remaining, ...addedWhileFlushing]);
  }
  return i === list.length;
}

// Quiet refresh when the person returns to the tab, so a staff status change shows without a reload.
const WAKE_MIN_MS = 8000;
let lastWake = 0;
async function pullAll(userId: string) {
  try {
    await flushPending(userId);
    const { data } = await supa().from("applications").select("*").eq("user_id", userId).order("applied_at", { ascending: false }).limit(500);
    if (data) writeLocal(userId, (data as Row[]).map(toApp));
  } catch { /* keep the fast copy when the connection fails */ }
}

export function useApplications() {
  const user = useAccount();
  const [items, setItems] = useState<Application[]>([]);
  const uidRef = useRef<string | null>(null);
  const busyRef = useRef(false);

  // Show this person's fast copy at once, then replace it with the truth from Supabase.
  useEffect(() => {
    if (user === undefined) return;
    const uid = user?.id ?? null;
    uidRef.current = uid;
    setItems(uid ? readLocal(uid) : []);
    const sync = () => { if (uidRef.current) setItems(readLocal(uidRef.current)); };
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVT, sync); window.removeEventListener("storage", sync); };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let live = true;
    (async () => {
      try {
        await flushPending(user.id);
        const { data, error } = await supa().from("applications").select("*").eq("user_id", user.id).order("applied_at", { ascending: false }).limit(500);
        if (!live || error || !data) return;
        const remote = (data as Row[]).map(toApp);
        writeLocal(user.id, remote);
        setItems(remote);
      } catch { /* keep the fast copy when the connection fails */ }
    })();
    return () => { live = false; };
  }, [user]);

  // When the connection returns, send the queued work and refresh the list.
  useEffect(() => {
    const onOnline = async () => {
      const uid = uidRef.current;
      if (!uid || busyRef.current) return;
      busyRef.current = true;
      try {
        if (await flushPending(uid)) {
          const { data } = await supa().from("applications").select("*").eq("user_id", uid).order("applied_at", { ascending: false }).limit(500);
          if (data) { const remote = (data as Row[]).map(toApp); writeLocal(uid, remote); setItems(remote); }
        }
      } catch {} finally { busyRef.current = false; }
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, []);

  // Coming back to the tab fetches the list from Supabase again. One fetch serves every card.
  useEffect(() => {
    const onWake = () => {
      if (document.visibilityState !== "visible") return;
      const uid = uidRef.current;
      if (!uid) return;
      const now = Date.now();
      if (now - lastWake < WAKE_MIN_MS) return;
      lastWake = now;
      void pullAll(uid);
    };
    window.addEventListener("focus", onWake);
    document.addEventListener("visibilitychange", onWake);
    return () => { window.removeEventListener("focus", onWake); document.removeEventListener("visibilitychange", onWake); };
  }, []);

  const has = (ref: string) => items.some((a) => a.ref === ref && APP_OPEN.includes(a.status));

  const add = (a: Omit<Application, "id" | "appliedAt" | "status">) => {
    const uid = uidRef.current;
    if (!uid) return;
    const cur = readLocal(uid);
    if (cur.some((x) => x.ref === a.ref && APP_OPEN.includes(x.status))) return;
    const app: Application = { ...a, id: `local-${a.ref}-${Date.now()}`, appliedAt: new Date().toISOString(), status: "submitted" };
    // Same job, withdrawn before: reuse that row on Supabase instead of making a second one.
    const prev = cur.find((x) => x.ref === a.ref);
    const next = prev ? { ...app, id: prev.id, appliedAt: prev.appliedAt } : app;
    writeLocal(uid, [next, ...cur.filter((x) => x.ref !== a.ref)]);
    queuePending(uid, { op: "add", app: next });
    void flushPending(uid).then((ok) => { if (!ok) return; });
  };

  const setStatus = (id: string, status: AppStatus) => {
    const uid = uidRef.current;
    if (!uid) return;
    writeLocal(uid, readLocal(uid).map((a) => (a.id === id ? { ...a, status } : a)));
    if (id.startsWith("local-")) {
      // Update the queued offline add op so the new status reaches Supabase on sync.
      writePending(
        uid,
        readPending(uid).map((p) => (p.op === "add" && p.app.id === id ? { ...p, app: { ...p.app, status } } : p)),
      );
      return;
    }
    queuePending(uid, { op: "status", id, status });
    void flushPending(uid);
  };
  const remove = (id: string) => {
    const uid = uidRef.current;
    if (!uid) return;
    writeLocal(uid, readLocal(uid).filter((a) => a.id !== id));
    if (id.startsWith("local-")) {
      // The add never reached Supabase: drop it from the queue instead of deleting nothing.
      writePending(uid, readPending(uid).filter((p) => !(p.op === "add" && p.app.id === id)));
      return;
    }
    queuePending(uid, { op: "remove", id });
    void flushPending(uid);
  };

  return {
    items, has, add,
    withdraw: (id: string) => setStatus(id, "withdrawn"),
    restore: (id: string) => setStatus(id, "submitted"),
    remove,
  };
}
