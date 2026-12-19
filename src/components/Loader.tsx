"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useAccount } from "@/lib/account";
import { supa } from "@/lib/supabase";

/**
 * KIMO loading screen: a skeleton scheme (animated grey bars) covers the whole
 * screen; only the KIMO logo stays real and sharp on top.
 * Total wait: about 2.0 s on phones, tablets and computers.
 *
 * It plays only on a full open of the site (not on page-to-page moves inside the site).
 * Who is signed in goes to their account after it. Who is not signed in stays on the
 * page they opened.
 */
const PLAY_MS = 1800;
const LIFT_MS = 200;

// A handful of skeleton blocks of mixed sizes, so the screen reads as a
// loading page rather than a flat colour.
const BLOCKS = [
  "h-10 w-2/3", "h-4 w-1/2", "h-4 w-1/3",
  "h-40 w-full", "h-4 w-3/4", "h-4 w-2/5",
  "h-24 w-full", "h-4 w-4/5", "h-4 w-1/2",
  "h-16 w-full", "h-4 w-2/3", "h-4 w-1/4",
];

export function Loader() {
  const path = usePathname();
  const user = useAccount();
  const [out, setOut] = useState(false);
  const [gone, setGone] = useState(false);

  const show = !gone;

  useEffect(() => {
    document.body.style.overflow = "hidden";

    let closed = false;
    let lift = 0;
    let kill = 0;
    let hold = 0;
    const leave = () => {
      if (closed) return;
      closed = true;
      setOut(true);
      lift = window.setTimeout(() => setGone(true), LIFT_MS);
    };
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    hold = window.setTimeout(leave, still ? 1200 : PLAY_MS);

    // Safety: never trap the person on this screen.
    kill = window.setTimeout(() => setGone(true), 3000);
    return () => {
      window.clearTimeout(hold);
      window.clearTimeout(lift);
      window.clearTimeout(kill);
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    if (gone) document.body.style.overflow = "";
  }, [gone]);

  useEffect(() => {
    if (path?.includes("/portal/jobseeker")) {
      try { window.sessionStorage.setItem("kimo-in-account", "1"); } catch {}
    }
  }, [path]);

  useEffect(() => {
    if (user === undefined || user === null) return;
    if (!path || path !== "/") return;
    try { if (window.sessionStorage.getItem("kimo-in-account") === "1") return; } catch {}
    let alive = true;
    const t = window.setTimeout(async () => {
      const { data: staff } = await supa().rpc("is_staff");
      if (alive) window.location.replace(staff ? "/portal/staff" : "/portal/jobseeker");
    }, PLAY_MS);
    return () => { alive = false; window.clearTimeout(t); };
  }, [user, path]);

  if (!show) return null;

  return (
    <div className="kimo-loader" role="status" aria-label="KIMO Travel Agency — preparing your journey" aria-live="polite" data-out={out || undefined}>
      <div className="kimo-loader-skel" aria-hidden>
        {BLOCKS.map((b, i) => (
          <span key={i} className={`kimo-skel-block ${b}`} />
        ))}
      </div>
      <div className="kimo-loader-logo">
        <svg className="kimo-loader-ring" viewBox="0 0 140 140" aria-hidden>
          <circle cx="70" cy="70" r="62" className="kimo-loader-ring-track" />
          <circle cx="70" cy="70" r="62" className="kimo-loader-ring-draw" />
        </svg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand-badge-256.webp?v=2"
          width={112}
          height={112}
          alt=""
          aria-hidden="true"
          className="kimo-loader-logo-img"
          decoding="async"
        />
        <span className="kimo-loader-wordmark">KIMO</span>
      </div>
      <span className="sr-only">Preparing your journey</span>
    </div>
  );
}
