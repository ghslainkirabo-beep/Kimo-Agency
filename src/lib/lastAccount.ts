"use client";
import type { User } from "@supabase/supabase-js";

// After signing out, Join still knows this phone/computer: it opens on "Sign in" with the email filled in.
// Kept in its own small file, so the big sign-in library is not loaded just to read a name.
const LAST = "kimo-last-account";
export function remember(u: Pick<User, "email" | "user_metadata">) {
  try { localStorage.setItem(LAST, JSON.stringify({ email: u.email ?? "", name: String(u.user_metadata?.full_name ?? u.user_metadata?.name ?? "") })); } catch {}
}
export function lastAccount(): { email: string; name: string } | null {
  try { return JSON.parse(localStorage.getItem(LAST) || "null"); } catch { return null; }
}
export function forget() { try { localStorage.removeItem(LAST); } catch {} }
