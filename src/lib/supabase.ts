"use client";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

// Public values (same as wrangler.jsonc vars). The publishable key is made to be public:
// Row Level Security decides what each person may read or change.
const URL = "https://acyevlqalzzlvmrbwywv.supabase.co";
const KEY = "sb_publishable_lq_B10Z9E14Bs6ewC49q1Q_xryjw7IO";

let client: SupabaseClient | null = null;
export function supa() {
  if (!client) client = createClient(URL, KEY, { auth: { flowType: "pkce", persistSession: true, detectSessionInUrl: true, storageKey: "kimo-auth" } });
  return client;
}

export type Portal = "jobseeker" | "employer" | "partner";
export const PORTALS: { id: Portal; label: string; note: string; icon: string; open: boolean }[] = [
  { id: "jobseeker", label: "Jobseeker", note: "Your profile, saved plans and every step", icon: "users", open: true },
  { id: "employer", label: "Employer", note: "Hire through KIMO — opening soon", icon: "work", open: false },
  { id: "partner", label: "Partner", note: "Schools and agencies — opening soon", icon: "globe", open: false },
];

// Who is signed in (null = nobody, undefined = still checking). Shared by the menu, Join and the portals.
export function useAccount() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    const auth = supa().auth;
    auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data } = auth.onAuthStateChange((_e, s) => {
      setUser(s?.user ?? null);
      if (s?.user) remember(s.user);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return user;
}

// After signing out, Join still knows this phone/computer: it opens on "Sign in" with the email filled in.
const LAST = "kimo-last-account";
export function remember(u: User) {
  try { localStorage.setItem(LAST, JSON.stringify({ email: u.email ?? "", name: String(u.user_metadata?.full_name ?? u.user_metadata?.name ?? "") })); } catch {}
}
export function lastAccount(): { email: string; name: string } | null {
  try { return JSON.parse(localStorage.getItem(LAST) || "null"); } catch { return null; }
}
export function forget() { try { localStorage.removeItem(LAST); } catch {} }
