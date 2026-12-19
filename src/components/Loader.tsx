"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useAccount } from "@/lib/account";
import { supa } from "@/lib/supabase";

/**
 * KIMO loading screen: the real logo-intro motion (cut from kimo-logo-rwanda-real.mp4)
 * plays full screen for 1.8 s, then the sheet lifts away in 0.2 s.
 * Total wait: about 2.0 s on phones, tablets and computers.
 *
 * The clip is one small muted H.264 file, so every device plays it without a library.
 * A poster frame shows at once, before the video is ready, and stays if the video
 * cannot play. Reduced motion gets the still poster and a short hold.
 *
 * It plays only on a full open of the site (not on page-to-page moves inside the site).
 * Who is signed in goes to their account after it. Who is not signed in stays on the
 * page they opened.
 */
const PLAY_MS = 1800;
const LIFT_MS = 200;

export function Loader() {
  const path = usePathname();
  const user = useAccount();
  const video = useRef<HTMLVideoElement>(null);
  const [out, setOut] = useState(false);
  const [gone, setGone] = useState(false);

  const show = !gone;

  useEffect(() => {
    // Seen once in this session (the boot script marks it before paint): no second wait.
    if (document.documentElement.classList.contains("kimo-seen")) { setGone(true); return; }
    try { window.sessionStorage.setItem("kimo-seen", "1"); } catch {}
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

    if (still) {
      video.current?.pause();
      hold = window.setTimeout(leave, 1200);
    } else {
      video.current?.play().catch(() => {});
      hold = window.setTimeout(leave, PLAY_MS);
    }

    // Safety: never trap the person on this screen.
    kill = window.setTimeout(() => setGone(true), 3000);
    return () => {
      window.clearTimeout(hold);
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
    }, PLAY_MS);
    return () => { alive = false; window.clearTimeout(t); };
  }, [user, path]);

  if (!show) return null;

  return (
    <div className="kimo-loader" role="status" aria-label="KIMO Travel Agency — preparing your journey" aria-live="polite" data-out={out || undefined}>
      <div className="kimo-loader-card">
        <video
          ref={video}
          className="kimo-loader-video"
          poster="/kimo-loader-poster.jpg"
          autoPlay
          muted
          playsInline
          preload="auto"
          disablePictureInPicture
          tabIndex={-1}
          aria-hidden
        >
          <source src="/kimo-loader.mp4" type="video/mp4" />
        </video>
        <div className="kimo-loader-line" aria-hidden><i /></div>
      </div>
      <span className="sr-only">Preparing your journey</span>
    </div>
  );
}
