"use client";
import { useEffect, useRef, useState } from "react";
import { supa, useAccount } from "@/lib/supabase";

// Applications a jobseeker makes from inside the account.
// The Supabase "applications" table is the truth, so the list follows the person on every device.
// This device also keeps a fast copy: it shows instantly, and work done without a connection is
// sent to Supabase when the connection returns. Nobody can read another person's rows (row security).
export type AppKind = "job-rw" | "job-abroad" | "study-abroad" | "live-abroad";
export type AppStatus = "submitted" | "withdrawn";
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
  appliedAt: string;
  status: AppStatus;
};

const KEY = "kimo-applications";
const PENDING_KEY = "kimo-applications-pending";
const IMPORTED_KEY = "kimo-applications-imported";
const EVT = "kimo-applications-change";

type Row = {
  id: string; kind: AppKind; ref: string; title: string; employer: string; country_code: string;
  city: string | null; salary: string | null; deadline: string | null; url: string | null;
  status: AppStatus; applied_at: string;
};
type Pending = { op: "add"; app: Application } | { op: "status"; id: string; status: AppStatus } | { op: "remove"; id: string };

const toApp = (r: Row): Application => ({
  id: r.id, kind: r.kind, ref: r.ref, title: r.title, employer: r.employer, countryCode: r.country_code,
  city: r.city, salary: r.salary, deadline: r.deadline, url: r.url, appliedAt: r.applied_at, status: r.status,
});
const toRow = (a: Application, userId: string) => ({
  user_id: userId, kind: a.kind, ref: a.ref.slice(0, 80), title: a.title.slice(0, 160), employer: a.employer.slice(0, 160),
  country_code: a.countryCode.slice(0, 3), city: a.city?.slice(0, 80) || null, salary: a.salary?.slice(0, 80) || null,
  deadline: a.deadline || null, url: a.url?.slice(0, 500) || null, status: a.status, applied_at: a.appliedAt,
});

function readLocal(): Application[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? (v as Application[]) : [];
  } catch { return []; }
}
function writeLocal(items: Application[]) {
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {}
  window.dispatchEvent(new Event(EVT));
}
function readPending(): Pending[] {
  try {
    const v = JSON.parse(localStorage.getItem(PENDING_KEY) || "[]");
    return Array.isArray(v) ? (v as Pending[]) : [];
  } catch { return []; }
}
function writePending(list: Pending[]) {
  try { localStorage.setItem(PENDING_KEY, JSON.stringify(list)); } catch {}
}
function queuePending(p: Pending) { writePending([...readPending().filter((x) => !(x.op === "status" && p.op === "status" && x.id === p.id)), p]); }

async function flushPending(userId: string) {
  const list = readPending();
  const done: Pending[] = [];
  for (const p of list) {
    try {
      const db = supa();
      if (p.op === "add") { const { error } = await db.from("applications").upsert(toRow(p.app, userId), { onConflict: "user_id,ref" }); if (error) throw error; }
      if (p.op === "status") { const { error } = await db.from("applications").update({ status: p.status }).eq("id", p.id).eq("user_id", userId); if (error) throw error; }
      if (p.op === "remove") { const { error } = await db.from("applications").delete().eq("id", p.id).eq("user_id", userId); if (error) throw error; }
      done.push(p);
    } catch { break; }
  }
  if (done.length) writePending(readPending().filter((x) => !done.includes(x)));
  return done.length === list.length;
}

export function useApplications() {
  const user = useAccount();
  const [items, setItems] = useState<Application[]>([]);
  const uidRef = useRef<string | null>(null);
  const busyRef = useRef(false);

  // Show the fast copy at once, then replace it with the truth from Supabase.
  useEffect(() => {
    const sync = () => setItems(readLocal());
    sync();
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVT, sync); window.removeEventListener("storage", sync); };
  }, []);

  useEffect(() => {
    if (user === undefined) return;
    uidRef.current = user?.id ?? null;
    if (!user) { setItems(readLocal()); return; }
    let live = true;
    (async () => {
      try {
        await flushPending(user.id);
        // One-time import: applications made before this table existed move up once.
        const imported = (() => { try { return localStorage.getItem(IMPORTED_KEY) === user.id; } catch { return false; } })();
        if (!imported) {
          const local = readLocal();
          if (local.length) {
            const rows = local.map((a) => toRow(a, user.id));
            await supa().from("applications").upsert(rows, { onConflict: "user_id,ref" });
          }
          try { localStorage.setItem(IMPORTED_KEY, user.id); } catch {}
        }
        const { data, error } = await supa().from("applications").select("*").eq("user_id", user.id).order("applied_at", { ascending: false }).limit(500);
        if (!live || error || !data) return;
        const remote = (data as Row[]).map(toApp);
        writeLocal(remote);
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
          if (data) { const remote = (data as Row[]).map(toApp); writeLocal(remote); setItems(remote); }
        }
      } catch {} finally { busyRef.current = false; }
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, []);

  const has = (ref: string) => items.some((a) => a.ref === ref && a.status === "submitted");

  const add = (a: Omit<Application, "id" | "appliedAt" | "status">) => {
    const cur = readLocal();
    if (cur.some((x) => x.ref === a.ref && x.status === "submitted")) return;
    const app: Application = { ...a, id: `local-${a.ref}-${Date.now()}`, appliedAt: new Date().toISOString(), status: "submitted" };
    // Same job, withdrawn before: reuse that row on Supabase instead of making a second one.
    const prev = cur.find((x) => x.ref === a.ref);
    const next = prev ? { ...app, id: prev.id, appliedAt: prev.appliedAt } : app;
    writeLocal([next, ...cur.filter((x) => x.ref !== a.ref)]);
    const uid = uidRef.current;
    if (!uid) return;
    queuePending({ op: "add", app: next });
    void flushPending(uid).then((ok) => { if (!ok) return; });
  };

  const setStatus = (id: string, status: AppStatus) => {
    writeLocal(readLocal().map((a) => (a.id === id ? { ...a, status } : a)));
    const uid = uidRef.current;
    if (!uid || id.startsWith("local-")) return;
    queuePending({ op: "status", id, status });
    void flushPending(uid);
  };
  const remove = (id: string) => {
    writeLocal(readLocal().filter((a) => a.id !== id));
    const uid = uidRef.current;
    if (!uid) return;
    if (id.startsWith("local-")) {
      // The add never reached Supabase: drop it from the queue instead of deleting nothing.
      writePending(readPending().filter((p) => !(p.op === "add" && p.app.id === id)));
      return;
    }
    queuePending({ op: "remove", id });
    void flushPending(uid);
  };

  return {
    items, has, add,
    withdraw: (id: string) => setStatus(id, "withdrawn"),
    restore: (id: string) => setStatus(id, "submitted"),
    remove,
  };
}
