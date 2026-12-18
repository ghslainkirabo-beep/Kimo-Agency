"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { LogoMark } from "./Logo";
import { useAccount } from "@/lib/account";
import { supa } from "@/lib/supabase";

/**
 * Altuvera-style loading screen, made for KIMO: the logo, the words
 * "From Rwanda to the world", "Preparing your journey …" and a percent
 * counter with a thin progress line. It plays only on a full open of the
 * site (not on page-to-page moves inside the site).
 *
 * Who is signed in goes to their account after it. Who is not signed in
 * stays on the page they opened. The account bar is the one exception the
 * boss asked for: it is the return path to the website.
 *
 * 14 Dec 2026: this screen shows at the first paint, so it carries no animation
 * library and no timeline. The parts move with CSS, the number counts on one
 * small frame loop, and the sheet lifts with a CSS transform.
 */
export function Loader() {
  const path = usePathname();
  const user = useAccount();
  const pct = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [out, setOut] = useState(false);
  const [gone, setGone] = useState(false);
  const played = useRef(false);

  // Show the loader only on a full open of the site or the account.
  // Page moves inside the site keep this component mounted, so it never replays there.
  const show = !gone;

  useEffect(() => {
    // A second run means the first run was cleaned up (for example the dev Strict Mode double effect).
    // Close the sheet so it never stays over the page and blocks every tap.
    if (played.current) { setGone(true); return; }
    played.current = true;
    // Seen once in this session (the boot script marks it before paint): no second wait.
    if (document.documentElement.classList.contains("kimo-seen")) { setGone(true); return; }
    try { window.sessionStorage.setItem("kimo-seen", "1"); document.documentElement.classList.add("kimo-seen"); } catch {}
    document.body.style.overflow = "hidden";

    let closed = false;
    let frame = 0;
    let lift = 0;
    let kill = 0;
    const leave = () => {
      if (closed) return;
      closed = true;
      setOut(true);
      lift = window.setTimeout(() => setGone(true), 200);
    };
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const paint = (v: number) => {
      if (pct.current) pct.current.textContent = `${Math.round(v * 100)}%`;
      if (bar.current) bar.current.style.transform = `scaleX(${v})`;
    };

    if (still) {
      paint(1);
      lift = window.setTimeout(leave, 120);
    } else {
      const t0 = performance.now();
      const step = (now: number) => {
        const v = Math.min(1, (now - t0) / 300);
        paint(v);
        if (v < 1 && !closed) frame = requestAnimationFrame(step);
        else leave();
      };
      frame = requestAnimationFrame(step);
    }

    // Safety: never trap the person on this screen.
    kill = window.setTimeout(() => setGone(true), 1400);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(lift);
      window.clearTimeout(kill);
      document.body.style.overflow = "";
    };
  }, []);

  // Release the scroll lock as soon as the sheet is gone. This component stays
  // mounted (it just renders nothing), so its cleanup never runs; without this
  // the body kept `overflow: hidden` and broke every `position: sticky` on the site.
  useEffect(() => {
    if (gone) document.body.style.overflow = "";
  }, [gone]);

  // Remember this session has been inside the account. The Website button
  // sets this on purpose, so it always works and never bounces back.
  useEffect(() => {
    if (path?.includes("/portal/jobseeker")) {
      try { window.sessionStorage.setItem("kimo-in-account", "1"); } catch {}
    }
  }, [path]);

  // Signed in and opening the home page from the installed app icon or a
  // saved browser link: go straight to the account, after the loader.
  // If this session already visited the account, the person came here on
  // purpose (for example with the Website button) — leave them on the page.
  useEffect(() => {
    if (user === undefined || user === null) return;
    if (!path || path !== "/") return;
    try { if (window.sessionStorage.getItem("kimo-in-account") === "1") return; } catch {}
    let alive = true;
    const t = window.setTimeout(async () => {
      const { data: staff } = await supa().rpc("is_staff");
      if (alive) window.location.replace(staff ? "/portal/staff" : "/portal/jobseeker");
    }, 1100);
    return () => { alive = false; window.clearTimeout(t); };
  }, [user, path]);

  if (!show) return null;

  const dots = [0, 1, 2].map((i) => <i key={i} aria-hidden />);

  return (
    <div className="kimo-loader" role="status" aria-label="KIMO Travel Agency — preparing your journey" aria-live="polite" data-out={out || undefined}>
      <div className="kimo-loader-card">
        <span className="kimo-loader-mark" data-load-mark>
          <LogoMark size={72} />
        </span>
        <p className="kimo-loader-name" data-load-word>KIMO</p>
        <p className="kimo-loader-tag" data-load-word>From Rwanda to the world</p>
        <p className="kimo-loader-prep" data-load-word>
          Preparing your journey
          <span className="kimo-loader-dots" data-load-dots aria-hidden>{dots}</span>
        </p>
        <div className="kimo-loader-track" aria-hidden>
          <div ref={bar} className="kimo-loader-bar" />
        </div>
        <p className="kimo-loader-pct"><span ref={pct}>0%</span></p>
        <p className="kimo-loader-plane" data-load-plane aria-hidden>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" /></svg>
        </p>
      </div>
    </div>
  );
}
