"use client";
import { useEffect, useState } from "react";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { remember } from "./lastAccount";

// The sign-in library is large (about 240 KB). Pages only need it to read the saved session,
// so it is downloaded after the page is shown, never before. This keeps the first view quick.
let pending: Promise<SupabaseClient> | null = null;
function authClient() {
  if (!pending) pending = import("./supabase").then((m) => m.supa());
  return pending;
}

/** Who is signed in (null = nobody, undefined = still checking). */
export function useAccount() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    let dead = false;
    let stop: (() => void) | undefined;
    const start = () => {
      authClient().then((client) => {
        if (dead) return;
        const auth = client.auth;
        auth.getSession().then(({ data }) => { if (!dead) setUser(data.session?.user ?? null); });
        const { data } = auth.onAuthStateChange((_e, s) => {
          if (dead) return;
          setUser(s?.user ?? null);
          if (s?.user) remember(s.user);
        });
        stop = () => data.subscription.unsubscribe();
      }).catch(() => { if (!dead) setUser(null); });
    };
    // Wait for the browser to be free, and for the news that the page is fully loaded.
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let timer: number | undefined;
    const queue = () => {
      if (w.requestIdleCallback) timer = w.requestIdleCallback(start, { timeout: 2000 });
      else timer = window.setTimeout(start, 800);
    };
    if (document.readyState === "complete") queue();
    else window.addEventListener("load", queue, { once: true });
    return () => {
      dead = true;
      window.removeEventListener("load", queue);
      if (timer !== undefined) {
        if (w.cancelIdleCallback) w.cancelIdleCallback(timer);
        else window.clearTimeout(timer);
      }
      stop?.();
    };
  }, []);
  return user;
}
