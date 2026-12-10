"use client";
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, T, useLocaleRouter, useT } from "@/i18n/client";
import { supa, useAccount, forget } from "@/lib/supabase";
import { useSaved } from "@/lib/saved";
import { haptic } from "@/lib/haptics";
import { destinations, destPhoto, destSlug, company } from "@/content/site";
import { Icon } from "./Icon";
import { Logo } from "./Logo";
import { openSearch } from "./SearchPalette";

type Profile = {
  full_name: string; phone: string; field: string; goals: string[]; countries: string[]; languages: string[];
  education: string; experience: string; available: string; about: string; consent_at: string | null; avatar_url: string;
};
const EMPTY: Profile = { full_name: "", phone: "", field: "", goals: [], countries: [], languages: [], education: "", experience: "", available: "", about: "", consent_at: null, avatar_url: "" };
const VIEWS = [
  { id: "overview", label: "Overview", icon: "home" },
  { id: "profile", label: "My profile", icon: "users" },
  { id: "journey", label: "My journey", icon: "plane" },
  { id: "saved", label: "Saved", icon: "heart" },
  { id: "messages", label: "Messages", icon: "chat" },
  { id: "privacy", label: "Privacy", icon: "shield" },
] as const;
type View = (typeof VIEWS)[number]["id"];
// Who this portal is for: anyone looking for a job in Rwanda, or to study, live or work abroad or in Rwanda.
const GOALS = [
  { id: "job-rw", label: "A job in Rwanda", where: "Rwanda" }, { id: "work-rw", label: "Work in Rwanda", where: "Rwanda" },
  { id: "study-rw", label: "Study in Rwanda", where: "Rwanda" }, { id: "live-rw", label: "Live in Rwanda", where: "Rwanda" },
  { id: "work-abroad", label: "Work abroad", where: "Abroad" }, { id: "study-abroad", label: "Study abroad", where: "Abroad" },
  { id: "live-abroad", label: "Live abroad", where: "Abroad" },
];
const LANGS = ["English", "French", "Kinyarwanda", "Swahili", "German", "Arabic"];
const EDU = ["Secondary school", "Diploma (A1)", "Bachelor's degree", "Master's degree", "Doctorate"];
const EXP = ["No experience yet", "Less than 1 year", "1–3 years", "3–5 years", "More than 5 years"];
// Where each chosen country sits on the night sky (decorative, spread so labels never touch).
const SPOTS = [[18, 26], [62, 18], [76, 46], [30, 58], [54, 66]];

const parts = (p: Profile, photo = "") => [
  { k: "Name", ok: !!p.full_name }, { k: "My goals", ok: p.goals.length > 0 }, { k: "Phone", ok: !!p.phone }, { k: "Work or studies", ok: !!p.field },
  { k: "Countries", ok: p.countries.length > 0 }, { k: "Languages", ok: p.languages.length > 0 },
  { k: "Education", ok: !!p.education }, { k: "Experience", ok: !!p.experience },     { k: "Available from", ok: !!p.available }, { k: "Profile photo", ok: !!(p.avatar_url || photo) },
];


// Hours between a country's time zone and Kigali (UTC+2), from the browser's own time-zone data.
function hoursFromKigali(tz: string, now = new Date()) {
  const part = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "shortOffset" }).formatToParts(now).find((x) => x.type === "timeZoneName")?.value ?? "GMT";
  const m = part.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
  const off = m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) + Number(m[3] ?? 0) / 60) : 0;
  return off - 2;
}

/** Segmented ring: one segment per profile part, filled when done (Pinea's ring, with honest data). */
function PartsRing({ parts, pct }: { parts: { k: string; ok: boolean }[]; pct: number }) {
  const n = parts.length, r = 44, C = 2 * Math.PI * r, gap = 3.2, seg = C / n - gap;
  return (
    <svg viewBox="0 0 120 120" className="size-36 shrink-0" role="img" aria-label={`${pct}%`}>
      <defs><linearGradient id="pr" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#8DBBDD" /><stop offset="1" stopColor="#639CC5" /></linearGradient></defs>
      {parts.map((s, i) => (
        <circle key={s.k} cx="60" cy="60" r={r} fill="none" strokeWidth="11" strokeLinecap="round" stroke={s.ok ? "url(#pr)" : "rgb(255 255 255 / .1)"}
          strokeDasharray={`${seg} ${C - seg}`} strokeDashoffset={-(i * (C / n)) + C / 4} className="pt-ring-seg" style={{ ["--i" as string]: i }} />
      ))}
      <circle cx="60" cy="60" r="31" fill="rgb(3 24 46 / .55)" />
      <text x="60" y="61" textAnchor="middle" fill="#F8F6EE" fontSize="22" fontWeight="650" className="tnum">{pct}%</text>
      <text x="60" y="76" textAnchor="middle" fill="rgb(248 246 238 / .55)" fontSize="8.5" letterSpacing=".6">COMPLETE</text>
    </svg>
  );
}

function Gauge({ pct, label }: { pct: number; label: string }) {
  const r = 46, c = Math.PI * r; // half circle
  return (
    <svg viewBox="0 0 120 70" className="w-full max-w-[150px]" role="img" aria-label={`${pct}% ${label}`}>
      <path d="M14 62a46 46 0 0 1 92 0" fill="none" stroke="rgb(255 255 255 / .12)" strokeWidth="10" strokeLinecap="round" />
      <path d="M14 62a46 46 0 0 1 92 0" fill="none" stroke="url(#pg)" strokeWidth="10" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} className="pt-gauge" />
      <defs><linearGradient id="pg" x1="0" x2="1"><stop offset="0" stopColor="#639CC5" /><stop offset="1" stopColor="#D9C9B2" /></linearGradient></defs>
      <text x="60" y="56" textAnchor="middle" className="tnum" fill="#F8F6EE" fontSize="22" fontWeight="600">{pct}%</text>
    </svg>
  );
}

function Ring({ done, total }: { done: number; total: number }) {
  const r = 38, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 100 100" className="size-28 shrink-0" aria-hidden>
      <circle cx="50" cy="50" r={r} fill="none" stroke="rgb(255 255 255 / .1)" strokeWidth="9" />
      <circle cx="50" cy="50" r={r} fill="none" stroke="#C96F4F" strokeWidth="9" strokeLinecap="round" transform="rotate(-90 50 50)"
        strokeDasharray={c} strokeDashoffset={c * (1 - done / total)} className="pt-gauge" />
      <text x="50" y="50" textAnchor="middle" fill="#F8F6EE" fontSize="22" fontWeight="600" className="tnum">{done}</text>
      <text x="50" y="66" textAnchor="middle" fill="#AAAAAA" fontSize="9">/ {total}</text>
    </svg>
  );
}

export function JobseekerPortal() {
  const tx = useT();
  const router = useLocaleRouter();
  const user = useAccount();
  const { items: saved } = useSaved();
  const [view, setView] = useState<View>("overview");
  const [p, setP] = useState<Profile>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [pin, setPin] = useState<string | null>(null);
  const [recover, setRecover] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [card, setCard] = useState(0);
  const [ptab, setPtab] = useState(0);
  const [photo, setPhoto] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMsg, setPhotoMsg] = useState("");
  const photoInput = useRef<HTMLInputElement>(null);
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(id); }, []);

  useEffect(() => {
    if (user === null) router.push("/join");
  }, [user, router]);

  useEffect(() => {
    const { data } = supa().auth.onAuthStateChange((e) => { if (e === "PASSWORD_RECOVERY") setRecover(true); });
    if (new URLSearchParams(location.search).get("reset")) setRecover(true);
    const h = location.hash.slice(1) as View;
    if (VIEWS.some((v) => v.id === h)) setView(h);
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    const meta = user.user_metadata ?? {};
    supa().from("jobseeker_profiles").select("*").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      setP(data ? { ...EMPTY, ...Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v ?? (Array.isArray((EMPTY as Record<string, unknown>)[k]) ? [] : "")])) } as Profile
        : { ...EMPTY, full_name: String(meta.full_name ?? meta.name ?? ""), phone: String(meta.phone ?? ""), consent_at: (meta.consent_at as string) ?? null });
      setLoaded(true);
    });
  }, [user]);

  const go = (v: View) => { setView(v); haptic("tick"); history.replaceState(null, "", `#${v}`); };
  // Cadre the face in the middle and shrink the file, so the photo stays light and sharp.
  const readPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setPhotoMsg(tx("Please choose a JPG, PNG or WebP photo.")); haptic("error"); return; }
    setPhotoBusy(true); setPhotoMsg("");
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const side = Math.min(img.width, img.height), size = 512;
      const canvas = document.createElement("canvas"); canvas.width = canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) { setPhotoBusy(false); return; }
      ctx.drawImage(img, (img.width - side) / 2, Math.max(0, (img.height - side) * 0.18), side, side, 0, 0, size, size);
      canvas.toBlob(async (blob) => {
        if (!blob) { setPhotoBusy(false); setPhotoMsg(tx("This photo could not be read.")); return; }
        const path = `${user.id}/avatar.webp`;
        const { error } = await supa().storage.from("avatars").upload(path, blob, { contentType: "image/webp", upsert: true, cacheControl: "3600" });
        if (error) { setPhotoBusy(false); setPhotoMsg(tx("Could not upload. Check your connection and try again.")); haptic("error"); return; }
        const { data } = supa().storage.from("avatars").getPublicUrl(path);
        const next = data.publicUrl;
        const { error: saveError } = await supa().from("jobseeker_profiles").upsert({ user_id: user.id, avatar_url: next, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
        if (saveError) { setPhotoBusy(false); setPhotoMsg(tx("The photo is uploaded. Save your profile to keep it.")); }
        setP((prev) => ({ ...prev, avatar_url: next }));
        setPhoto(next);
        setPhotoBusy(false);
        setPhotoMsg(tx("Photo saved"));
        haptic("success");
        setTimeout(() => setPhotoMsg(""), 2200);
      }, "image/webp", 0.86);
    };
    img.onerror = () => { URL.revokeObjectURL(url); setPhotoBusy(false); setPhotoMsg(tx("This photo could not be read.")); haptic("error"); };
    img.src = url;
  };
  const removePhoto = async () => {
    if (!user) return;
    setPhotoBusy(true); setPhotoMsg("");
    const { error } = await supa().storage.from("avatars").remove([`${user.id}/avatar.webp`]);
    if (error) { setPhotoBusy(false); setPhotoMsg(tx("Could not remove the photo. Try again.")); haptic("error"); return; }
    await supa().from("jobseeker_profiles").upsert({ user_id: user.id, avatar_url: null, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    setP((prev) => ({ ...prev, avatar_url: "" }));
    setPhoto(""); setPhotoBusy(false); setPhotoMsg(tx("Photo removed")); haptic("tick");
    setTimeout(() => setPhotoMsg(""), 2200);
  };
  const list = parts(p, photo);
  const pct = Math.round((list.filter((x) => x.ok).length / list.length) * 100);
  const chosen = useMemo(() => p.countries.map((c) => destinations.find((d) => d.code === c)).filter(Boolean) as typeof destinations, [p.countries]);
  const steps = [
    { k: "Create your account", ok: true },
    { k: "Complete your profile", ok: pct >= 75 },
    { k: "Say what you want: Rwanda or abroad", ok: p.goals.length > 0 },
    { k: "Choose up to 5 countries", ok: chosen.length > 0 || (p.goals.length > 0 && p.goals.every((g) => g.endsWith("-rw"))) },
    { k: "Send your plan for a written price", ok: false, href: "/plan" },
  ];
  const stepsDone = steps.filter((s) => s.ok).length;
  const next = steps.find((s) => !s.ok);
  const bg = (chosen[0] && destPhoto[chosen[0].code]) || "lake-kivu";
  const first = (p.full_name || user?.email || "").split(/[\s@]/)[0];
  const initials = (p.full_name || user?.email || "?").split(/\s+/).map((s) => s[0]).join("").slice(0, 2).toUpperCase();
  const savedPhoto = photo || p.avatar_url;
  const active = pin ? chosen.find((d) => d.code === pin) : null;

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    const f = new FormData(e.currentTarget);
    const consent = p.consent_at ?? (f.get("consent") === "on" ? new Date().toISOString() : null);
    if (!consent) { setMsg(tx("Please accept the privacy notice to save your profile.")); haptic("error"); return; }
    const row = {
      user_id: user.id, consent_at: consent, updated_at: new Date().toISOString(),
      full_name: String(f.get("full_name") || "").trim().slice(0, 120), phone: String(f.get("phone") || "").trim().slice(0, 40),
      field: String(f.get("field") || "").trim().slice(0, 80), education: String(f.get("education") || ""), experience: String(f.get("experience") || ""),
      available: String(f.get("available") || ""), about: String(f.get("about") || "").trim().slice(0, 1200),
      goals: p.goals.slice(0, 6), countries: p.countries.slice(0, 5), languages: p.languages.slice(0, 8), avatar_url: p.avatar_url || null,
    };
    setBusy(true);
    const { error } = await supa().from("jobseeker_profiles").upsert(row);
    setBusy(false);
    if (error) { setMsg(tx("Could not save. Check your connection and try again.")); haptic("error"); return; }
    setP({ ...p, ...row, avatar_url: row.avatar_url ?? "" }); setMsg(tx("Saved")); haptic("success");
    setTimeout(() => setMsg(""), 2200);
  };

  const toggle = (key: "countries" | "languages" | "goals", v: string, max: number) => {
    const has = p[key].includes(v);
    if (!has && p[key].length >= max) { haptic("error"); return; }
    haptic("tick");
    setP({ ...p, [key]: has ? p[key].filter((x) => x !== v) : [...p[key], v] });
  };

  const signOut = async () => { haptic("tap"); await supa().auth.signOut(); router.push("/join"); };
  const download = () => {
    const blob = new Blob([JSON.stringify({ account: { email: user?.email, created_at: user?.created_at }, profile: p }, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "kimo-my-data.json"; a.click(); URL.revokeObjectURL(a.href);
  };
  const del = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (new FormData(e.currentTarget).get("confirm") !== "DELETE") { setMsg(tx("Type DELETE to confirm.")); haptic("error"); return; }
    const { error } = await supa().rpc("delete_my_account");
    if (error) { setMsg(tx("Could not delete. Please try again.")); return; }
    forget(); await supa().auth.signOut(); router.push("/");
  };
  const newPw = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const pw = String(new FormData(e.currentTarget).get("pw") || "");
    if (pw.length < 8) { setMsg(tx("Choose a password of 8 characters or more.")); haptic("error"); return; }
    const { error } = await supa().auth.updateUser({ password: pw });
    if (error) { setMsg(tx("Could not change the password. Please try again.")); return; }
    setRecover(false); setMsg(tx("Your new password is saved.")); haptic("success");
    history.replaceState(null, "", location.pathname);
  };

  if (!user || !loaded) {
    return <div className="pt-stage grid min-h-[100svh] place-items-center"><div className="pt-loader" aria-label={tx("Loading your account")} /></div>;
  }

  return (
    <div className="pt-stage">
      <div aria-hidden className="pt-bg">
        {/* eslint-disable-next-line @next/next/no-img-element -- decorative background */}
        <img key={bg} src={`/photos/${bg}-1600.webp`} alt="" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1400px] px-3 pb-24 pt-24 sm:px-5 lg:pt-28">
        {/* the portal's own bar: focus mode, the website menu steps aside */}
        <div className="pt-bar">
          <Link href="/" className="pt-glass pt-brand" aria-label={tx("Back to the website")}><Logo /></Link>
          <button onClick={openSearch} className="pt-glass pt-search">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
            <span><T>{"Search countries, steps, tours…"}</T></span><kbd className="pt-kbd">⌘K</kbd>
          </button>
          <Link href="/" className="pt-glass pt-back"><Icon name="arrow" size={15} className="rotate-180" /><span><T>{"Website"}</T></span></Link>
          <div className="pt-glass pt-user">
            {savedPhoto ? (/* eslint-disable-next-line @next/next/no-img-element -- the person's own profile photo */ <img src={savedPhoto} alt="" className="pt-avatar-img" />) : <span className="pt-avatar-fallback">{initials}</span>}
            <span className="hidden leading-tight sm:block"><span className="block text-[14px] font-semibold text-white">{p.full_name || user.email}</span><span className="block text-[12px] text-white/60"><T>{"Jobseeker"}</T></span></span>
          </div>
        </div>

        <div className="pt-grid">
          {/* side menu */}
          <nav aria-label={tx("Portal")} className="pt-glass pt-side">
            {VIEWS.map((v) => (
              <button key={v.id} onClick={() => go(v.id)} aria-current={view === v.id ? "page" : undefined} className="pt-side-btn" data-haptic>
                <Icon name={v.icon} size={18} /><span><T>{v.label}</T></span>
              </button>
            ))}
            <button onClick={signOut} className="pt-side-btn mt-auto opacity-70" data-haptic><Icon name="arrow" size={18} /><span><T>{"Sign out"}</T></span></button>
          </nav>

          {recover && (
            <form onSubmit={newPw} className="pt-glass pt-card lg:col-span-2">
              <h2 className="pt-h"><T>{"Choose your new password"}</T></h2>
              <div className="flex flex-wrap gap-2"><input name="pw" type="password" autoComplete="new-password" minLength={8} className="pt-in flex-1" placeholder={tx("8 characters or more")} /><button className="pt-btn"><T>{"Save password"}</T></button></div>
            </form>
          )}

          {view === "overview" && (
            <>
              <div className="pt-ov">
                {/* the sky: Kigali and the countries you chose, joined by flight paths */}
                <section className="pt-map" aria-label={tx("Your countries")}>
                  <svg className="pt-arcs" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                    {chosen.map((d, i) => {
                      const [x, y] = SPOTS[i], hx = 9, hy = 88, cx = (hx + x) / 2, cy = Math.min(hy, y) - 22;
                      return <path key={d.code} d={`M${hx} ${hy} Q${cx} ${cy} ${x} ${y}`} className="pt-arc" data-on={pin === d.code || undefined} style={{ ["--i" as string]: i }} />;
                    })}
                  </svg>
                  <span className="pt-home" style={{ left: "9%", top: "88%" }} aria-hidden />
                  <span className="pt-chip pt-chip-home"><span className="pt-pulse" /><T>{"Kigali"}</T> · <T>{"You are here"}</T></span>
                  {chosen.length === 0 && (
                    <div className="pt-empty-map">
                      <p className="text-lg font-semibold text-white"><T>{"Where do you want to go?"}</T></p>
                      <p className="text-white/70"><T>{"Choose up to 5 countries in your profile. They appear here."}</T></p>
                      <button className="pt-btn" onClick={() => go("profile")}><T>{"Choose countries"}</T></button>
                    </div>
                  )}
                  {chosen.map((d, i) => (
                    <button key={d.code} className="pt-pin" style={{ left: `${SPOTS[i][0]}%`, top: `${SPOTS[i][1]}%`, ["--d" as string]: `${300 + i * 110}ms` }}
                      aria-pressed={pin === d.code} onClick={() => { setPin(pin === d.code ? null : d.code); haptic("tick"); }}>
                      <span className="pt-pin-label">{pin === d.code ? <Icon name="plane" size={14} /> : <span className={`fi fi-${d.code} rounded-[3px]`} />} <T>{d.country}</T>
                        <em>· {new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", timeZone: d.tz }).format(now)}</em></span>
                      <span className="pt-pin-stem" /><span className="pt-pin-dot" />
                    </button>
                  ))}
                  {active && (
                    <div className="pt-glass pt-detail" role="dialog" aria-label={tx(active.country)}>
                      {destPhoto[active.code] && (/* eslint-disable-next-line @next/next/no-img-element */ <img src={`/photos/${destPhoto[active.code]}-800.webp`} alt="" className="pt-detail-img" />)}
                      <p className="text-[15px] font-semibold text-white"><T>{active.country}</T> · <T>{active.city}</T></p>
                      <p className="text-[13px] text-white/65">{active.currency} · <T>{active.language}</T> · {new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", timeZone: active.tz }).format(now)}</p>
                      <Link href={`/destinations/${destSlug(active.country)}`} className="pt-btn mt-2 w-full justify-center"><T>{"Open country page"}</T><Icon name="arrow" size={16} /></Link>
                    </div>
                  )}
                </section>

                {/* the cards: on a computer they sit around the map; on a phone they are a deck you swipe */}
                <div className="pt-deck" onScroll={(e) => { const el = e.currentTarget; const i = Math.round(el.scrollLeft / el.clientWidth); if (i !== card) { setCard(i); haptic("tick"); } }}>
                  <section className="pt-glass pt-card pt-a-ring">
                    <h2 className="pt-h"><T>{"Profile mix"}</T></h2>
                    <p className="pt-sub"><T>{"Each part of your profile, filled or still open"}</T></p>
                    <div className="flex items-center gap-5">
                      <PartsRing parts={list} pct={pct} />
                      <ul className="grid min-w-0 gap-2 text-[14px]">
                        <li className="flex items-center gap-2 text-white"><i className="pt-key bg-[#8DBBDD]" /><T vars={{ n: list.filter((x) => x.ok).length }}>{"{n} parts done"}</T></li>
                        <li className="flex items-center gap-2 text-white/70"><i className="pt-key bg-white/15" /><T vars={{ n: list.filter((x) => !x.ok).length }}>{"{n} still open"}</T></li>
                        {list.filter((x) => !x.ok).slice(0, 3).map((x) => (
                          <li key={x.k}><button onClick={() => go("profile")} className="pt-badge"><T>{x.k}</T> →</button></li>
                        ))}
                      </ul>
                    </div>
                  </section>
                  <section className="pt-glass pt-card pt-a-time">
                    <div className="flex items-baseline justify-between gap-2"><h2 className="pt-h"><T>{"Time from Kigali"}</T></h2><span className="pt-sub tnum">{new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Kigali" }).format(now)} · Kigali</span></div>
                    <p className="pt-sub"><T>{"Hours ahead or behind, for the countries you chose — live"}</T></p>
                    {chosen.length === 0 ? <p className="mt-4 text-[14px] text-white/60"><T>{"Choose countries to see them here."}</T></p> : (
                      <div className="pt-bars" role="list">
                        {chosen.map((d, i) => {
                          const h = hoursFromKigali(d.tz, now), hgt = Math.min(Math.abs(h), 12) / 12 * 100;
                          return (
                            <div key={d.code} role="listitem" className="pt-bar-col" aria-label={`${d.country}: ${h >= 0 ? "+" : "−"}${Math.abs(h)} h`}>
                              <span className="pt-bar-val tnum">{h === 0 ? "0 h" : `${h > 0 ? "+" : "−"}${Math.abs(h)} h`}</span>
                              <div className="pt-bar-track">
                                <span className="pt-bar-zero" />
                                <span className="pt-bar-fill" data-neg={h < 0 || undefined} style={{ height: `${Math.max(hgt / 2, h === 0 ? 1.5 : 4)}%`, ["--i" as string]: i }} />
                              </div>
                              <span className={`fi fi-${d.code} rounded-[3px]`} />
                              <span className="pt-bar-name"><T>{d.country}</T></span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                <div className="pt-glass pt-card pt-a-hello">
                  <div className="flex items-center gap-3">
                    <button type="button" className="pt-hello-face" onClick={() => { go("profile"); setPtab(0); }} aria-label={tx("Open my profile")}>
                      {savedPhoto ? (/* eslint-disable-next-line @next/next/no-img-element -- the person's own profile photo */ <img src={savedPhoto} alt="" />) : <span>{initials}</span>}
                    </button>
                    <h2 className="pt-h mb-0 flex-1"><T vars={{ n: first }}>{"Hello, {n}"}</T></h2>
                    <button className="pt-ic" aria-label={tx("Edit profile")} onClick={() => go("profile")}><Icon name="arrow" size={16} /></button>
                  </div>
                  {p.goals.length > 0 && (
                    <div className="mb-3 flex flex-wrap gap-1.5">{p.goals.map((g) => <span key={g} className="pt-badge"><T>{GOALS.find((x) => x.id === g)?.label ?? g}</T></span>)}</div>
                  )}
                  <div className="pt-tiles">
                    <div className="pt-tile"><span className="pt-tl"><T>{"Profile"}</T></span><Gauge pct={pct} label={tx("complete")} /></div>
                    <div className="pt-tile">
                      <span className="pt-tl"><T>{"Countries"}</T></span>
                      <span className="pt-big tnum">{chosen.length}<small className="text-white/50"> / 5</small></span>
                      <span className="pt-stems" aria-hidden>{[0, 1, 2, 3, 4].map((i) => <i key={i} data-on={i < chosen.length || undefined} />)}</span>
                    </div>
                    <div className="pt-tile"><span className="pt-tl"><T>{"Saved"}</T></span><span className="pt-big tnum">{saved.length}</span><Link href="/saved" className="pt-badge"><T>{"Dream Board"}</T></Link></div>
                    <div className="pt-tile"><span className="pt-tl"><T>{"Journey"}</T></span><span className="pt-big tnum">{stepsDone}<small className="text-white/50"> / {steps.length}</small></span><span className="pt-badge"><T>{"steps done"}</T></span></div>
                  </div>
                </div>

                <div className="pt-glass pt-card pt-a-next">
                  <p className="pt-tl"><T>{"Your next step"}</T></p>
                  <p className="mb-3 text-[17px] font-semibold text-white">{next ? <T>{next.k}</T> : <T>{"All done — we'll be in touch"}</T>}</p>
                  <div className="pt-segs" aria-hidden>{steps.map((s) => <i key={s.k} data-on={s.ok || undefined} />)}</div>
                  {next && (next.href ? <Link href={next.href} className="pt-btn mt-3"><T>{"Start"}</T><Icon name="arrow" size={16} /></Link>
                    : <button className="pt-btn mt-3" onClick={() => go("profile")}><T>{"Start"}</T><Icon name="arrow" size={16} /></button>)}
                </div>

                <div className="pt-glass pt-card pt-a-msgs">
                  <div className="flex items-center justify-between"><h2 className="pt-h"><T>{"Messages"}</T></h2><button className="text-[13px] text-white/60" onClick={() => go("messages")}><T>{"View all"}</T></button></div>
                  <p className="text-[14px] text-white/65"><T>{"No messages yet. Our advisors write here after you send your plan."}</T></p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link href="/plan" className="pt-btn"><T>{"Send my plan"}</T></Link>
                    {company.whatsapp && <a href={`https://wa.me/${company.whatsapp}`} target="_blank" rel="noopener" className="pt-btn pt-btn-ghost"><Icon name="chat" size={15} /><T>{"Talk to us"}</T></a>}
                  </div>
                </div>
                </div>
                <div className="pt-dots" aria-hidden>{[0, 1, 2, 3, 4].map((i) => <i key={i} data-on={i === card || undefined} />)}</div>
              </div>
            </>
          )}

          {view === "profile" && (
            <form onSubmit={save} className="pt-glass pt-card lg:col-span-2">
              <h2 className="pt-h"><T>{"My profile"}</T></h2>
              <p className="mb-3 text-[14px] text-white/75"><T>{"Filled once, used for every plan you send."}</T></p>
              <div className="pt-photo-row">
                <button type="button" className="pt-photo-face" data-haptic onClick={() => { photoInput.current?.click(); }} aria-label={tx(savedPhoto ? "Change photo" : "Add photo")}>
                  {savedPhoto ? (/* eslint-disable-next-line @next/next/no-img-element -- the person's own profile photo */ <img src={savedPhoto} alt="" />) : <span className="pt-photo-initials">{initials}</span>}
                  <span className="pt-photo-cam" aria-hidden><Icon name="users" size={14} /></span>
                </button>
                <div className="min-w-0">
                  <p className="pt-photo-title"><T>{savedPhoto ? "Profile photo" : "Add your photo"}</T></p>
                  <p className="pt-photo-note"><T>{"JPG, PNG or WebP. It shows on your profile."}</T></p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" className="pt-btn pt-photo-btn" disabled={photoBusy} onClick={() => { photoInput.current?.click(); }}><Icon name="users" size={15} /><T>{photoBusy ? "Uploading…" : savedPhoto ? "Change photo" : "Add photo"}</T></button>
                    {savedPhoto && <button type="button" className="pt-btn pt-btn-ghost pt-remove-btn" disabled={photoBusy} onClick={() => { void removePhoto(); }}><T>{"Remove"}</T></button>}
                  </div>
                  {photoMsg && <p role="status" className="pt-photo-msg">{photoMsg}</p>}
                </div>
                <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={readPhoto} aria-label={tx("Choose a photo")} />
              </div>
              <div className="pt-tabs" role="tablist">{["Basics", "What I want", "Countries", "Languages & me"].map((l, i) => (
                <button type="button" role="tab" key={l} aria-selected={ptab === i} onClick={() => { setPtab(i); haptic("tick"); }} className="pt-tab"><T>{l}</T></button>
              ))}</div>
              <div className="pt-pane">
              <div hidden={ptab !== 0} className="grid gap-3 sm:grid-cols-2">
                <label className="pt-f"><span><T>{"Full name"}</T></span><input name="full_name" defaultValue={p.full_name} maxLength={120} className="pt-in" autoComplete="name" /></label>
                <label className="pt-f"><span><T>{"Phone (WhatsApp)"}</T></span><input name="phone" defaultValue={p.phone} maxLength={40} className="pt-in" type="tel" autoComplete="tel" /></label>
                <label className="pt-f"><span><T>{"Work or studies you want"}</T></span><input name="field" defaultValue={p.field} maxLength={80} className="pt-in" placeholder={tx("e.g. Nursing, IT, Hotel work")} /></label>
                <label className="pt-f"><span><T>{"Available from"}</T></span><input name="available" defaultValue={p.available} type="month" className="pt-in" /></label>
                <label className="pt-f"><span><T>{"Education"}</T></span><select name="education" defaultValue={p.education} className="pt-in"><option value="">—</option>{EDU.map((x) => <option key={x} value={x}>{tx(x)}</option>)}</select></label>
                <label className="pt-f"><span><T>{"Experience"}</T></span><select name="experience" defaultValue={p.experience} className="pt-in"><option value="">—</option>{EXP.map((x) => <option key={x} value={x}>{tx(x)}</option>)}</select></label>
              </div>
              <fieldset hidden={ptab !== 1}><legend className="pt-tl mb-2"><T>{"What I want (choose all that fit)"}</T></legend>
                {(["Rwanda", "Abroad"] as const).map((w) => (
                  <div key={w} className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="w-20 text-[13px] font-semibold text-white/55"><T>{w === "Rwanda" ? "In Rwanda" : "Abroad"}</T></span>
                    {GOALS.filter((g) => g.where === w).map((g) => (
                      <button type="button" key={g.id} aria-pressed={p.goals.includes(g.id)} onClick={() => toggle("goals", g.id, 6)} className="pt-pick"><T>{g.label}</T></button>
                    ))}
                  </div>
                ))}
              </fieldset>
              <fieldset hidden={ptab !== 2}><legend className="pt-tl mb-2"><T vars={{ n: p.countries.length }}>{"Countries (up to 5) · {n} chosen"}</T></legend>
                <div className="flex flex-wrap gap-2">{destinations.map((d) => (
                  <button type="button" key={d.code} aria-pressed={p.countries.includes(d.code)} onClick={() => toggle("countries", d.code, 5)} className="pt-pick"><span className={`fi fi-${d.code} rounded-[2px]`} /> <T>{d.country}</T></button>
                ))}</div>
              </fieldset>
              <div hidden={ptab !== 3}>
              <fieldset><legend className="pt-tl mb-2"><T>{"Languages I speak"}</T></legend>
                <div className="flex flex-wrap gap-2">{LANGS.map((l) => (
                  <button type="button" key={l} aria-pressed={p.languages.includes(l)} onClick={() => toggle("languages", l, 8)} className="pt-pick"><T>{l}</T></button>
                ))}</div>
              </fieldset>
              <label className="pt-f mt-4"><span><T>{"About me (optional)"}</T></span><textarea name="about" defaultValue={p.about} maxLength={1200} rows={3} className="pt-in" /></label>
              </div>
              </div>
              {!p.consent_at && (
                <label className="mt-4 flex items-start gap-2 text-[14px] text-white/80"><input type="checkbox" name="consent" className="mt-1" />
                  <span><T>{"I agree that KIMO keeps my details to help with my plans, as in the"}</T> <Link href="/privacy" className="underline"><T>{"privacy notice"}</T></Link>.</span></label>
              )}
              <div className="mt-5 flex items-center gap-3"><button className="pt-btn" disabled={busy}>{busy ? <T>{"Saving…"}</T> : <T>{"Save"}</T>}</button>{msg && <span role="status" className="text-[14px] text-[#D9C9B2]">{msg}</span>}</div>
            </form>
          )}

          {view === "journey" && (
            <section className="pt-glass pt-card lg:col-span-2">
              <h2 className="pt-h"><T>{"My journey"}</T></h2>
              <div className="mb-5 flex items-center gap-5"><Ring done={stepsDone} total={steps.length} /><p className="text-white/70"><T>{"Each step opens the next. When you send your plan, an advisor answers with a written price."}</T></p></div>
              <ol className="grid gap-2">
                {steps.map((s, i) => (
                  <li key={s.k} className="pt-step" data-on={s.ok || undefined}>
                    <span className="pt-step-n">{s.ok ? <Icon name="check" size={15} /> : i + 1}</span>
                    <span className="flex-1 text-white"><T>{s.k}</T></span>
                    {!s.ok && (s.href ? <Link href={s.href} className="pt-badge"><T>{"Open"}</T></Link> : <button className="pt-badge" onClick={() => go("profile")}><T>{"Open"}</T></button>)}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {view === "saved" && (
            <section className="pt-glass pt-card lg:col-span-2">
              <h2 className="pt-h"><T>{"Saved"}</T></h2>
              <p className="text-white/70"><T vars={{ n: saved.length }}>{"{n} saved on this device."}</T></p>
              <Link href="/saved" className="pt-btn mt-3"><T>{"Open my Dream Board"}</T><Icon name="arrow" size={16} /></Link>
            </section>
          )}

          {view === "messages" && (
            <section className="pt-glass pt-card lg:col-span-2">
              <h2 className="pt-h"><T>{"Messages"}</T></h2>
              <p className="text-white/70"><T>{"No messages yet. Our advisors write here after you send your plan."}</T></p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href="/plan" className="pt-btn"><T>{"Send my plan"}</T></Link>
                {company.whatsapp && <a href={`https://wa.me/${company.whatsapp}`} target="_blank" rel="noopener" className="pt-btn pt-btn-ghost"><T>{"WhatsApp us"}</T></a>}
              </div>
            </section>
          )}

          {view === "privacy" && (
            <section className="pt-glass pt-card lg:col-span-2">
              <h2 className="pt-h"><T>{"Privacy"}</T></h2>
              <p className="mb-4 text-white/70"><T>{"Your data is yours. See it, take it, or delete it — Rwanda's data law (058/2021)."}</T></p>
              <div className="flex flex-wrap gap-2"><button className="pt-btn" onClick={download}><T>{"Download my data"}</T></button><button className="pt-btn pt-btn-ghost" onClick={signOut}><T>{"Sign out"}</T></button></div>
              <details className="mt-6"><summary className="cursor-pointer text-[#E9A58D]"><T>{"Delete my account"}</T></summary>
                <form onSubmit={del} className="mt-3 grid gap-2">
                  <p className="text-[14px] text-white/70"><T>{"This removes your account and profile for good. Type DELETE to confirm."}</T></p>
                  <div className="flex flex-wrap gap-2"><input name="confirm" className="pt-in flex-1" autoComplete="off" /><button className="pt-btn pt-danger"><T>{"Delete for good"}</T></button></div>
                  {msg && <span role="status" className="text-[14px] text-[#E9A58D]">{msg}</span>}
                </form>
              </details>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

