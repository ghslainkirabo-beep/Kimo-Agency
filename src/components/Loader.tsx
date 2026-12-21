"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useAccount } from "@/lib/account";
import { supa } from "@/lib/supabase";

/**
 * KIMO loading screen: a skeleton of the Rwanda trips page (header, chips and
 * trip cards) covers the whole screen; only the KIMO logo stays real and sharp
 * on top, playing the same intro as the brand video — gold dot draws the ring,
 * then the logo grows in.
 * Total wait: about 2.0 s on phones, tablets and computers.
 *
 * It plays only on a full open of the site (not on page-to-page moves inside the site).
 * Who is signed in goes to their account after it. Who is not signed in stays on the
 * page they opened.
 */
const PLAY_MS = 1800;
const LIFT_MS = 200;

const CHIPS = 5;
const CARDS = 6;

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
        <div className="kimo-skel-page">
          <div className="kimo-skel-head">
            <span className="kimo-skel-block kimo-skel-sm" />
            <span className="kimo-skel-block kimo-skel-title" />
            <span className="kimo-skel-block kimo-skel-half" />
          </div>
          <div className="kimo-skel-chips">
            {Array.from({ length: CHIPS }).map((_, i) => (
              <span key={i} className="kimo-skel-block kimo-skel-chip" />
            ))}
          </div>
          <div className="kimo-skel-grid">
            {Array.from({ length: CARDS }).map((_, i) => (
              <div key={i} className="kimo-skel-card">
                <span className="kimo-skel-block kimo-skel-photo" />
                <span className="kimo-skel-block kimo-skel-meta" />
                <span className="kimo-skel-block kimo-skel-line" />
                <span className="kimo-skel-block kimo-skel-line kimo-skel-half" />
                <div className="kimo-skel-row">
                  <span className="kimo-skel-block kimo-skel-chip-sm" />
                  <span className="kimo-skel-block kimo-skel-chip-sm" />
                </div>
                <div className="kimo-skel-foot">
                  <span className="kimo-skel-block kimo-skel-price" />
                  <span className="kimo-skel-block kimo-skel-btn" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="kimo-loader-logo" aria-hidden>
        <span className="kimo-loader-glow" />
        <svg className="kimo-loader-ring" viewBox="0 0 140 140">
          <circle cx="70" cy="70" r="66" className="kimo-loader-ring-track" />
          <circle cx="70" cy="70" r="66" className="kimo-loader-ring-draw" />
          <circle cx="0" cy="0" r="6" className="kimo-loader-ring-dot">
            <animateMotion dur="0.85s" begin="0s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.35 0.1 0.35 1" path="M70,4 A66,66 0 1,1 69.99,4" />
          </circle>
        </svg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand-badge-256.webp?v=2"
          width={108}
          height={108}
          alt=""
          aria-hidden="true"
          className="kimo-loader-logo-img"
          decoding="async"
        />
      </div>
      <span className="sr-only">Preparing your journey</span>
    </div>
  );
}
