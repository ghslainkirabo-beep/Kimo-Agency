"use client";
import { useEffect, useState } from "react";

// Applications a jobseeker makes from inside the account, kept on their own device
// (same way the Dream Board is kept). Each one remembers the job and its status.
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
const EVT = "kimo-applications-change";

function read(): Application[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? (v as Application[]) : [];
  } catch { return []; }
}
function write(items: Application[]) {
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {}
  window.dispatchEvent(new Event(EVT));
}

export function useApplications() {
  const [items, setItems] = useState<Application[]>([]);
  useEffect(() => {
    const sync = () => setItems(read());
    sync();
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVT, sync); window.removeEventListener("storage", sync); };
  }, []);
  const has = (ref: string) => items.some((a) => a.ref === ref && a.status === "submitted");
  const add = (a: Omit<Application, "id" | "appliedAt" | "status">) => {
    const cur = read();
    if (cur.some((x) => x.ref === a.ref && x.status === "submitted")) return;
    write([{ ...a, id: `${a.ref}-${Date.now()}`, appliedAt: new Date().toISOString(), status: "submitted" }, ...cur]);
  };
  const setStatus = (id: string, status: AppStatus) => write(read().map((a) => (a.id === id ? { ...a, status } : a)));
  const remove = (id: string) => write(read().filter((a) => a.id !== id));
  return {
    items, has, add,
    withdraw: (id: string) => setStatus(id, "withdrawn"),
    restore: (id: string) => setStatus(id, "submitted"),
    remove,
  };
}
