
"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as RPointerEvent,
} from "react";
import { Link, T, useLang, useLocaleRouter, useT } from "@/i18n/client";
import { supa, PORTALS, lastAccount, forget, type Portal } from "@/lib/supabase";
import { haptic } from "@/lib/haptics";
import { Icon } from "./Icon";
import { JoinScene } from "./JoinScene";
import { Playfair_Display } from "next/font/google";

const serif = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-serif",
});

type Mode = "in" | "up" | "forgot" | "sent";
type EmployerType = "individual" | "company" | "organization";

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

const score = (p: string) =>
  p.length < 8
    ? p.length
      ? 1
      : 0
    : /[A-Z]/.test(p) && /\d/.test(p) && p.length >= 10
      ? 3
      : 2;

export function JoinForm() {
  const tx = useT();
  const lang = useLang();
  const router = useLocaleRouter();
  const base = lang === "en" ? "" : `/${lang}`;

  const [portal, setPortal] = useState<Portal>("jobseeker");
  const [employerType, setEmployerType] =
    useState<EmployerType>("individual");

  const [mode, setMode] = useState<Mode>("in");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const [burst, setBurst] = useState(0);
  const [google, setGoogle] = useState<boolean | null>(null);
  const [sentTo, setSentTo] = useState("");

  const card = useRef<HTMLDivElement>(null);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (mode !== "in") setTouched(true);
  }, [mode]);

  const [last, setLast] = useState<{
    email: string;
    name: string;
  } | null>(null);

  // Already signed in → send the user to the correct portal.
  useEffect(() => {
    let active = true;

    supa().auth.getSession().then(async ({ data }) => {
      if (!active || !data.session) return;

      const user = data.session.user;
      const { data: staff } = await supa().rpc("is_staff");

      if (!active) return;

      const selectedPortal = user.user_metadata?.portal;

      if (staff) {
        router.push("/portal/staff");
      } else if (selectedPortal === "employer") {
        router.push("/portal/employer");
      } else {
        router.push("/portal/jobseeker");
      }
    });

    const l = lastAccount();

    if (l?.email) {
      setLast(l);
      setMode("in");
    }

    fetch(
      "https://acyevlqalzzlvmrbwywv.supabase.co/auth/v1/settings",
      {
        headers: {
          apikey:
            "sb_publishable_lq_B10Z9E14Bs6ewC49q1Q_xryjw7IO",
        },
      }
    )
      .then((r) => r.json())
      .then((s) => setGoogle(!!s?.external?.google))
      .catch(() => setGoogle(false));

    return () => {
      active = false;
    };
  }, [router]);

  const tilt = (e: RPointerEvent) => {
    const el = card.current;

    if (!el || e.pointerType !== "mouse") return;

    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;

    el.style.setProperty("--rx", `${(0.5 - y) * 6}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * 8}deg`);
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
  };

  const untilt = () => {
    const el = card.current;
    el?.style.setProperty("--rx", "0deg");
    el?.style.setProperty("--ry", "0deg");
  };

  const fail = (m: string) => {
    setErr(m);
    haptic("error");
    card.current?.classList.remove("join-shake");
    void card.current?.offsetWidth;
    card.current?.classList.add("join-shake");
  };

  const withGoogle = async () => {
    setErr("");
    setNote("");

    // Google OAuth does not yet create the employer profile metadata
    // required by the employer signup trigger.
    if (mode === "up" && portal === "employer") {
      setNote(
        tx("For employer registration, please use your email and password.")
      );
      haptic("tap");
      return;
    }

    if (!google) {
      setNote(
        tx("Google sign-in opens very soon. For now, use your email.")
      );
      haptic("tap");
      return;
    }

    haptic("tap");

    const destination =
      portal === "employer"
        ? "/portal/employer"
        : "/portal/jobseeker";

    const { error } = await supa().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${location.origin}${base}${destination}`,
      },
    });

    if (error) {
      fail(tx("Google sign-in did not start. Please try again."));
    }
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (busy) return;

    setErr("");
    setNote("");

    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") || "").trim();
    const auth = supa().auth;

    const at = email.indexOf("@");

    if (
      at < 1 ||
      email.indexOf(".", at) < at + 2 ||
      /\s/.test(email)
    ) {
      return fail(
        tx("Enter your email address, like name@example.com.")
      );
    }

    if (mode !== "forgot" && !pw) {
      return fail(tx("Enter your password."));
    }

    setBusy(true);

    try {
      // PASSWORD RECOVERY
      if (mode === "forgot") {
        const { error } = await auth.resetPasswordForEmail(email, {
          redirectTo: `${location.origin}${base}/portal/jobseeker?reset=1`,
        });

        if (error) {
          return fail(
            tx("We could not send the email. Check the address and try again.")
          );
        }

        setSentTo(email);
        setMode("sent");
        haptic("success");
        return;
      }

      // SIGN IN
      if (mode === "in") {
        const { error } = await auth.signInWithPassword({
          email,
          password: pw,
        });

        if (error) {
          return fail(
            /confirm/i.test(error.message)
              ? tx("Please open the link we emailed you first, then sign in.")
              : tx("Email or password is not right.")
          );
        }

        haptic("success");
        setBurst((b) => b + 1);

        const { data: staff } = await supa().rpc("is_staff");
        const { data: userData } = await auth.getUser();

        const userPortal = userData.user?.user_metadata?.portal;

        setTimeout(() => {
          if (staff) {
            router.push("/portal/staff");
          } else if (userPortal === "employer") {
            router.push("/portal/employer");
          } else {
            router.push("/portal/jobseeker");
          }
        }, 650);

        return;
      }

      // CREATE ACCOUNT
      if (f.get("consent") !== "on") {
        return fail(
          tx("Please accept the privacy notice to create your account.")
        );
      }

      if (pw.length < 8) {
        return fail(
          tx("Choose a password of 8 characters or more.")
        );
      }

      const fullName = String(f.get("name") || "").trim().slice(0, 120);
      const phone = String(f.get("phone") || "").trim().slice(0, 40);

      if (!fullName) {
        return fail(tx("Please enter your full name."));
      }

      let companyName = "";

      if (portal === "employer") {
        if (
          !["individual", "company", "organization"].includes(employerType)
        ) {
          return fail(tx("Please select your employer type."));
        }

        if (employerType !== "individual") {
          companyName = String(f.get("company_name") || "").trim();

          if (companyName.length < 2) {
            return fail(
              tx("Please enter your company or organization name.")
            );
          }
        }
      }

      const signupMetadata: Record<string, string> = {
        full_name: fullName,
        phone,
        portal,
        consent_at: new Date().toISOString(),
        lang,
      };

      if (portal === "employer") {
        signupMetadata.employer_type = employerType;

        if (companyName) {
          signupMetadata.company_name = companyName;
        }
      }

      const { data, error } = await auth.signUp({
        email,
        password: pw,
        options: {
          emailRedirectTo: `${location.origin}${base}/portal/${portal}`,
          data: signupMetadata,
        },
      });

      if (error) {
        return fail(
          /registered|exists/i.test(error.message)
            ? tx("This email already has an account. Sign in instead.")
            : tx("We could not create your account. Please try again.")
        );
      }

      haptic("success");
      setBurst((b) => b + 1);

      if (data.session) {
        setTimeout(() => {
          router.push(`/portal/${portal}`);
        }, 650);
        return;
      }

      setSentTo(email);
      setMode("sent");
    } catch {
      fail(
        tx("No connection. Check your internet and try again.")
      );
    } finally {
      setBusy(false);
    }
  };

  const meter = score(pw);
  const up = mode === "up";
  const side = up;
  const moved = mode !== "in" || touched;

  const pic =
    mode === "up"
      ? "gorillas-volcanoes"
      : mode === "in"
        ? "paris-aerial-sunset"
        : "lake-kivu";

  const place =
    mode === "up"
      ? "Volcanoes National Park, Rwanda"
      : mode === "in"
        ? "Paris at sunset"
        : "Lake Kivu, Rwanda";

  return (
    <div className={`join-stage join-v2 ${serif.variable}`}>
      <div aria-hidden className="jv-bg">
        <img
          key={pic}
          src={`/photos/${pic}-1600.webp`}
          alt=""
          decoding="async"
        />
      </div>

      <JoinScene burst={burst} />
      <div aria-hidden className="join-grain" />

      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-6xl flex-col items-center justify-center gap-7 px-4 pb-16 pt-24 sm:px-5 lg:pt-28">
        <div className="text-center text-[#F8F6EE]">
          <p className="join-kicker">
            <span className="join-dot" />
            <T>{"KIMO · one door to the world"}</T>
          </p>

          <h1 className="jv-title">
            <span
              className="join-line"
              style={{ ["--d" as string]: "0ms" }}
            >
              <T>{"Your world"}</T>
            </span>{" "}
            <span
              className="join-line join-grad"
              style={{ ["--d" as string]: "120ms" }}
            >
              <T>{"starts here"}</T>
              <span className="text-[var(--gold)]">.</span>
            </span>
          </h1>
        </div>

        <div className="join-wrap w-full max-w-[1040px]">
          <div
            ref={card}
            className="join-card jv-card"
            data-up={side || undefined}
            data-moved={moved || undefined}
            onPointerMove={tilt}
            onPointerLeave={untilt}
          >
            <span aria-hidden className="join-rim" />
            <span aria-hidden className="join-spot" />

            {/* PHOTO PANEL */}
            <aside className="jv-photo" aria-live="polite">
              <img
                key={pic}
                src={`/photos/${pic}-1600.webp`}
                alt=""
                className="jv-photo-img"
                decoding="async"
                fetchPriority="auto"
              />

              <span aria-hidden className="jv-photo-shade" />

              <div className="jv-photo-body">
                <span className="jv-badge">
                  <Icon name={side ? "users" : "plane"} size={22} />
                </span>

                <h2 key={`t-${side}`} className="jv-photo-h">
                  {(side ? tx("One of us?") : tx("New here?"))
                    .split(" ")
                    .map((w, i) => (
                      <span
                        key={i}
                        className="jv-word"
                        style={{ ["--i" as string]: i }}
                      >
                        {w}&nbsp;
                      </span>
                    ))}
                </h2>

                <p key={`p-${side}`} className="jv-photo-p">
                  {side ? (
                    <T>
                      {"Sign in to see your profile, your countries and every step of your journey."}
                    </T>
                  ) : (
                    <T>
                      {"Create your free account: one profile for study, work and travel plans — in Rwanda or abroad."}
                    </T>
                  )}
                </p>

                <button
                  type="button"
                  className="jv-ghost"
                  data-haptic
                  onClick={() => {
                    setMode(side ? "in" : "up");
                    setErr("");
                    setNote("");
                    haptic("tick");
                  }}
                >
                  {side ? (
                    <T>{"Sign in"}</T>
                  ) : (
                    <T>{"Create account"}</T>
                  )}
                </button>

                <ul className="jv-perks">
                  {[
                    "Fill your details once, use them everywhere",
                    "Follow every step of your journey",
                    "Your data stays yours: see it, change it, delete it",
                  ].map((p) => (
                    <li key={p}>
                      <span className="join-tick">
                        <Icon name="check" size={13} />
                      </span>
                      <T>{p}</T>
                    </li>
                  ))}
                </ul>
              </div>

              <span className="jv-place">
                <T>{place}</T>
              </span>
            </aside>

            {/* FORM PANEL */}
            <div className="jv-form">
              <div
                role="radiogroup"
                aria-label={tx("Choose your portal")}
                className="join-portals"
              >
                {PORTALS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    role="radio"
                    aria-checked={portal === p.id}
                    disabled={!p.open}
                    data-haptic
                    onClick={() => {
                      setPortal(p.id);
                      setErr("");
                      setNote("");
                      haptic("tick");
                    }}
                    className="join-portal"
                  >
                    <Icon name={p.icon} size={18} />
                    <span className="font-semibold">
                      <T>{p.label}</T>
                    </span>
                    {!p.open && (
                      <small>
                        <T>{"Soon"}</T>
                      </small>
                    )}
                  </button>
                ))}
              </div>

              {mode === "sent" ? (
                <div className="join-sent" role="status">
                  <div className="join-env">
                    <Icon name="mail" size={34} />
                  </div>

                  <h2 className="text-2xl font-semibold text-ink">
                    <T>{"Check your email"}</T>
                  </h2>

                  <p className="text-ink-2">
                    <T vars={{ to: sentTo }}>
                      {"We sent a link to {to}. Open it on this device to continue. Look in Spam if it is not there."}
                    </T>
                  </p>

                  <button
                    type="button"
                    className="join-link"
                    onClick={() => {
                      setMode("in");
                      setErr("");
                      setNote("");
                    }}
                  >
                    <T>{"Back to sign in"}</T>
                  </button>
                </div>
              ) : (
                <>
                  {mode !== "forgot" ? (
                    <div
                      role="tablist"
                      className="join-tabs"
                      data-up={up || undefined}
                    >
                      <span aria-hidden className="join-tab-pill" />

                      <button
                        type="button"
                        role="tab"
                        aria-selected={!up}
                        data-haptic
                        onClick={() => {
                          setMode("in");
                          setErr("");
                          setNote("");
                        }}
                      >
                        <T>{"Sign in"}</T>
                      </button>

                      <button
                        type="button"
                        role="tab"
                        aria-selected={up}
                        data-haptic
                        onClick={() => {
                          setMode("up");
                          setErr("");
                          setNote("");
                        }}
                      >
                        <T>{"Create account"}</T>
                      </button>
                    </div>
                  ) : (
                    <h2 className="mb-1 text-2xl font-semibold text-ink">
                      <T>{"Set a new password"}</T>
                    </h2>
                  )}

                  <h2 key={mode} className="join-h">
                    {mode === "in" && last?.name ? (
                      <T vars={{ n: last.name.split(" ")[0] }}>
                        {"Welcome back, {n}."}
                      </T>
                    ) : mode === "in" ? (
                      <T>{"Welcome back."}</T>
                    ) : mode === "up" ? (
                      <T>{"Open your door."}</T>
                    ) : (
                      <T>{"We'll email you a link."}</T>
                    )}
                  </h2>

                  {mode !== "forgot" && (
                    <>
                      <button
                        type="button"
                        onClick={withGoogle}
                        className="join-google"
                        data-haptic
                      >
                        <GoogleMark />
                        <span>
                          <T>{"Continue with Google"}</T>
                        </span>
                      </button>

                      <div className="join-or">
                        <span>
                          <T>{"or with email"}</T>
                        </span>
                      </div>
                    </>
                  )}

                  <form
                    onSubmit={submit}
                    noValidate
                    className="grid gap-3"
                  >
                    <input
                      type="text"
                      name="website"
                      tabIndex={-1}
                      autoComplete="off"
                      className="hidden"
                      aria-hidden
                    />

                    {up && (
                      <label className="join-f">
                        <input
                          name="name"
                          autoComplete="name"
                          placeholder=" "
                          required
                          maxLength={120}
                        />
                        <span>
                          <T>{"Enter the Company  Name"}</T>
                        </span>
                      </label>
                    )}

                    <label className="join-f">
                      <input
                        key={last?.email ?? ""}
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        placeholder=" "
                        required
                        defaultValue={
                          mode === "in" ? last?.email : undefined
                        }
                      />
                      <span>
                        <T>{" Enter th  compamy Email"}</T>
                      </span>
                    </label>

                    {up && (
                      <label className="join-f join-phone">
                        <b>+250</b>
                        <input
                          name="phone"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel-national"
                          placeholder=" "
                          maxLength={20}
                        />
                        <span>
                          <T>{"Enter the company WhatsApp number "}</T>
                        </span>
                      </label>
                    )}

                    {/* EMPLOYER TYPE */}
                    {up && portal === "employer" && (
                      <div className="grid gap-2">
                        <label className="text-sm font-semibold text-ink">
                          <T>{"What type of employer are you?"}</T>
                        </label>

                        <div className="grid grid-cols-3 gap-2">
                          {(
                            [
                              {
                                id: "individual",
                                label: "Individual",
                                icon: "user",
                              },
                              {
                                id: "company",
                                label: "Company",
                                icon: "building-2",
                              },
                              {
                                id: "organization",
                                label: "Organization",
                                icon: "landmark",
                              },
                            ] as const
                          ).map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              aria-pressed={employerType === item.id}
                              onClick={() => {
                                setEmployerType(item.id);
                                setErr("");
                                haptic("tick");
                              }}
                              className={`flex min-h-[76px] flex-col items-center justify-center gap-1 rounded-xl border px-2 py-3 text-center text-xs font-semibold transition ${
                                employerType === item.id
                                  ? "border-[#D4AF37] bg-[#D4AF37]/10 text-ink shadow-sm"
                                  : "border-black/10 bg-white/60 text-ink-2 hover:border-[#D4AF37]/60"
                              }`}
                            >
                              <Icon name={item.icon} size={20} />
                              <T>{item.label}</T>
                            </button>
                          ))}
                        </div>

                        {employerType !== "individual" && (
                          <label className="join-f">
                            <input
                              name="company_name"
                              type="text"
                              placeholder=" "
                              required
                              maxLength={160}
                              autoComplete="organization"
                            />
                            <span>
                              {employerType === "company" ? (
                                <T>{"Company name"}</T>
                              ) : (
                                <T>{"Organization name"}</T>
                              )}
                            </span>
                          </label>
                        )}

                        <p className="text-xs leading-relaxed text-ink-3">
                          {employerType === "individual" ? (
                            <T>
                              {"Register as an individual employer using your personal details."}
                            </T>
                          ) : employerType === "company" ? (
                            <T>
                              {"Register your business or registered company."}
                            </T>
                          ) : (
                            <T>
                              {"Register your NGO, institution, association or other organization."}
                            </T>
                          )}
                        </p>
                      </div>
                    )}

                    {mode !== "forgot" && (
                      <div>
                        <label className="join-f join-pw">
                          <input
                            name="password"
                            type={show ? "text" : "password"}
                            value={pw}
                            onChange={(e) => setPw(e.target.value)}
                            placeholder=" "
                            required
                            autoComplete={
                              up ? "new-password" : "current-password"
                            }
                            minLength={up ? 8 : undefined}
                            onKeyUp={(e) =>
                              setCaps(
                                e.getModifierState?.("CapsLock") ?? false
                              )
                            }
                          />

                          <span>
                            {up ? (
                              <T>{"Choose a password (8 or more)"}</T>
                            ) : (
                              <T>{"Password"}</T>
                            )}
                          </span>

                          <button
                            type="button"
                            className="join-eye"
                            aria-pressed={show}
                            aria-label={
                              show
                                ? tx("Hide password")
                                : tx("Show password")
                            }
                            onClick={() => setShow((s) => !s)}
                          >
                            <svg
                              viewBox="0 0 24 24"
                              width="20"
                              height="20"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                              aria-hidden
                            >
                              <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
                              <circle cx="12" cy="12" r="3" />
                              {show && <path d="M4 4l16 16" />}
                            </svg>
                          </button>
                        </label>

                        {caps && (
                          <small className="mt-1 block text-[13px] text-[var(--gold)]">
                            <T>{"Caps Lock is on"}</T>
                          </small>
                        )}

                        {up && (
                          <div
                            className="join-meter"
                            data-s={meter}
                            aria-live="polite"
                          >
                            <i />
                            <i />
                            <i />
                            <small>
                              {meter === 0 ? (
                                <T>{"8 characters or more"}</T>
                              ) : meter === 1 ? (
                                <T>{"Too short"}</T>
                              ) : meter === 2 ? (
                                <T>{"Good"}</T>
                              ) : (
                                <T>{"Strong"}</T>
                              )}
                            </small>
                          </div>
                        )}
                      </div>
                    )}

                    {up && (
                      <label className="join-consent">
                        <input type="checkbox" name="consent" />
                        <span>
                          <T>
                            {"I agree that KIMO keeps my details to help with my plans, as in the"}
                          </T>{" "}
                          <Link href="/privacy" className="underline">
                            <T>{"privacy notice"}</T>
                          </Link>
                          .
                        </span>
                      </label>
                    )}

                    {err && (
                      <p role="alert" className="join-err">
                        {err}
                      </p>
                    )}

                    {note && (
                      <p role="status" className="join-note">
                        {note}
                      </p>
                    )}

                    <button
                      className="join-go"
                      disabled={busy}
                      data-haptic
                    >
                      <span>
                        {busy ? (
                          <T>{"One moment…"}</T>
                        ) : mode === "in" ? (
                          <T>{"Sign in"}</T>
                        ) : mode === "up" ? (
                          <T>{"Create my account"}</T>
                        ) : (
                          <T>{"Send the link"}</T>
                        )}
                      </span>

                      <Icon name="arrow" size={18} />
                    </button>
                  </form>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[14px]">
                    {mode === "in" && (
                      <button
                        type="button"
                        className="join-link"
                        onClick={() => {
                          setMode("forgot");
                          setErr("");
                          setNote("");
                        }}
                      >
                        <T>{"Forgot password?"}</T>
                      </button>
                    )}

                    {mode === "in" && last && (
                      <button
                        type="button"
                        className="join-link"
                        onClick={() => {
                          forget();
                          setLast(null);
                        }}
                      >
                        <T>{"Not you?"}</T>
                      </button>
                    )}

                    {mode === "forgot" && (
                      <button
                        type="button"
                        className="join-link"
                        onClick={() => {
                          setMode("in");
                          setErr("");
                          setNote("");
                        }}
                      >
                        <T>{"Back to sign in"}</T>
                      </button>
                    )}

                    <span className="text-ink-3">
                      <T>{"No documents are uploaded here."}</T>
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
