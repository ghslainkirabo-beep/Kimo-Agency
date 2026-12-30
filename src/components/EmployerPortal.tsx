
"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Link } from "@/i18n/client";
import { supa, useAccount } from "@/lib/supabase";

type EmployerProfile = {
  id: string;
  user_id: string;
  employer_type: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  company_name: string | null;
  registration_number: string | null;
  country: string;
  city: string | null;
  address: string | null;
  website: string | null;
  logo_url: string | null;
  description: string | null;
  verification_status: string;
  rejection_reason: string | null;
};

type EmployerJob = {
  id: string;
  title: string;
  employer: string;
  region: "rwanda" | "abroad";
  country_code: string;
  city: string | null;
  category: string | null;
  kind: string;
  summary: string | null;
  requirements: string | null;
  salary_label: string | null;
  deadline: string;
  created_at: string;
  published: boolean;
  employer_id: string | null;
};

type Applicant = {
  id: string;
  user_id: string;
  ref: string;
  title: string;
  employer: string;
  status: string;
  applied_at: string;
  cover_letter: string | null;
};

type Tab = "overview" | "jobs" | "post" | "applicants" | "profile";

const initialJob = {
  title: "",
  region: "rwanda" as "rwanda" | "abroad",
  country_code: "RW",
  city: "",
  category: "",
  kind: "Full Time",
  summary: "",
  requirements: "",
  salary_label: "",
  deadline: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

export default function EmployerPortal() {
  const user = useAccount();
  const router = useRouter();

  const [profile, setProfile] = useState<EmployerProfile | null>(null);
  const [jobs, setJobs] = useState<EmployerJob[]>([]);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [tab, setTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [jobForm, setJobForm] = useState(initialJob);

  const [now, setNow] = useState(0);

useEffect(() => {
  setNow(Date.now());

  const interval = window.setInterval(() => {
    setNow(Date.now());
  }, 60_000);

  return () => window.clearInterval(interval);
}, []);


  const [profileForm, setProfileForm] = useState({
    contact_name: "",
    contact_email: "",
    contact_phone: "",
    company_name: "",
    country: "",
    city: "",
    address: "",
    website: "",
    description: "",
  });

  const loadPortal = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    setError("");

    try {
      const db = supa();

      const { data: profileData, error: profileError } = await db
        .from("employer_profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (profileError) throw profileError;

      if (!profileData) {
        setProfile(null);
        setLoading(false);
        return;
      }

      const p = profileData as EmployerProfile;
      setProfile(p);

      setProfileForm({
        contact_name: p.contact_name || "",
        contact_email: p.contact_email || "",
        contact_phone: p.contact_phone || "",
        company_name: p.company_name || "",
        country: p.country || "",
        city: p.city || "",
        address: p.address || "",
        website: p.website || "",
        description: p.description || "",
      });

      const { data: jobData, error: jobsError } = await db
        .from("jobs")
        .select("*")
        .eq("employer_id", user.id)
        .order("created_at", { ascending: false });

      if (jobsError) throw jobsError;

      const myJobs = (jobData || []) as EmployerJob[];
      setJobs(myJobs);

      if (myJobs.length) {
        const ids = myJobs.map((job) => job.id);

        const { data: applicationData, error: applicationError } = await db
          .from("applications")
          .select("id,user_id,ref,title,employer,status,applied_at,cover_letter")
          .in("ref", ids)
          .order("applied_at", { ascending: false });

        if (applicationError) throw applicationError;
        setApplicants((applicationData || []) as Applicant[]);
      } else {
        setApplicants([]);
      }
  } catch (e) {
  console.error("Employer portal error details:", e);
  setError(
    e instanceof Error
      ? e.message
      : JSON.stringify(e)
  );
} finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user === undefined) return;

    if (user === null) {
      router.replace("/join");
      return;
    }

    if (user.user_metadata?.portal !== "employer") {
      router.replace(
        user.user_metadata?.portal === "jobseeker"
          ? "/portal/jobseeker"
          : "/join"
      );
      return;
    }

    loadPortal();
  }, [user, router, loadPortal]);

  const stats = useMemo(() => {
    const published = jobs.filter((job) => job.published).length;
    const pending = jobs.filter((job) => !job.published).length;
  const recent = applicants.filter((app) => {
  const date = new Date(app.applied_at).getTime();
  return now > 0 && now - date < 7 * 86400000;
}).length;

    return {
      total: jobs.length,
      published,
      pending,
      applicants: applicants.length,
      recent,
    };
  }, [jobs, applicants, now]);

  async function submitJob(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user || !profile) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const { error: insertError } = await supa().from("jobs").insert({
        title: jobForm.title.trim(),
        employer: profile.company_name || profile.contact_name,
        region: jobForm.region,
        country_code: jobForm.country_code.trim().toUpperCase(),
        city: jobForm.city.trim() || null,
        category: jobForm.category.trim() || null,
        kind: jobForm.kind,
        summary: jobForm.summary.trim() || null,
        requirements: jobForm.requirements.trim() || null,
        salary_label: jobForm.salary_label.trim() || null,
        deadline: new Date(`${jobForm.deadline}T23:59:00`).toISOString(),
        posted_by: profile.contact_name,
        employer_id: user.id,
        published: false,
        checked_by: null,
      });

      if (insertError) throw insertError;

      setJobForm(initialJob);
      setSuccess("Your job has been submitted and is waiting for KIMO admin review.");
      setTab("jobs");
      await loadPortal();
    } catch (e) {
      console.error(e);
      setError("We could not submit this job. Please check the details and try again.");
    } finally {
      setSaving(false);
    }
  }

  async function saveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!profile) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const { error: updateError } = await supa()
        .from("employer_profiles")
        .update({
          contact_name: profileForm.contact_name.trim(),
          contact_email: profileForm.contact_email.trim(),
          contact_phone: profileForm.contact_phone.trim(),
          company_name: profileForm.company_name.trim() || null,
          country: profileForm.country.trim(),
          city: profileForm.city.trim() || null,
          address: profileForm.address.trim() || null,
          website: profileForm.website.trim() || null,
          description: profileForm.description.trim() || null,
        })
        .eq("user_id", profile.user_id);

      if (updateError) throw updateError;

      setSuccess("Your company profile has been updated.");
      await loadPortal();
    } catch (e) {
      console.error(e);
      setError("Could not update your company profile. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const menu: { id: Tab; label: string; icon: string }[] = [
    { id: "overview", label: "Overview", icon: "◫" },
    { id: "jobs", label: "My Jobs", icon: "▤" },
    { id: "post", label: "Post a Job", icon: "+" },
    { id: "applicants", label: "Applicants", icon: "♙" },
    { id: "profile", label: "Company Profile", icon: "◎" },
  ];

  if (user === undefined || loading) {
    return (
      <main className="min-h-[70vh] grid place-items-center bg-slate-50 px-5">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-800" />
          <p className="text-sm font-medium text-slate-500">Loading your employer workspace...</p>
        </div>
      </main>
    );
  }

  if (!user) return null;

  if (!profile) {
    return (
      <main className="min-h-[75vh] bg-slate-50 px-5 py-20">
        <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-blue-50 text-3xl">◎</div>
          <h1 className="text-2xl font-black text-slate-900">Employer profile not found</h1>
          <p className="mt-3 text-sm leading-6 text-slate-500">
            We could not find an employer profile connected to this account.
            Please contact KIMO support for assistance.
          </p>
          <Link href="/contact" className="mt-6 inline-flex rounded-xl bg-blue-900 px-6 py-3 font-bold text-white">
            Contact KIMO
          </Link>
        </div>
      </main>
    );
  }

  const verification = (profile.verification_status || "").toLowerCase();

  if (verification !== "approved") {
    const rejected = verification === "rejected";

    return (
      <main className="min-h-[80vh] bg-slate-50 px-5 py-16">
        <div className="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-gradient-to-br from-[#0B3B70] to-[#062647] px-8 py-10 text-white">
            <p className="text-xs font-bold uppercase tracking-[.2em] text-amber-300">KIMO Employer Centre</p>
            <h1 className="mt-3 text-3xl font-black">
              {rejected ? "Verification needs attention" : "Your employer account is under review"}
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-6 text-blue-100">
              {rejected
                ? "KIMO needs you to review the information below before your employer account can be approved."
                : "Thank you for registering with KIMO. Our team is reviewing your employer information. Your recruitment workspace will become available after approval."}
            </p>
          </div>

          <div className="p-8">
            <div className={`rounded-2xl p-5 ${rejected ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-900"}`}>
              <p className="text-xs font-bold uppercase tracking-wider">Verification status</p>
              <p className="mt-1 text-xl font-black">{profile.verification_status}</p>
              {rejected && profile.rejection_reason && (
                <p className="mt-2 text-sm leading-6">{profile.rejection_reason}</p>
              )}
            </div>

            <div className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Contact person</p>
                <p className="mt-1 font-bold text-slate-800">{profile.contact_name}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Company / Organisation</p>
                <p className="mt-1 font-bold text-slate-800">{profile.company_name || "Individual employer"}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Email</p>
                <p className="mt-1 break-all font-bold text-slate-800">{profile.contact_email}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Phone</p>
                <p className="mt-1 font-bold text-slate-800">{profile.contact_phone}</p>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/contact" className="rounded-xl bg-[#0B3B70] px-5 py-3 text-sm font-bold text-white">
                Contact KIMO Support
              </Link>
              <button onClick={loadPortal} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700">
                Refresh status
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F3F6FA] text-slate-800">
      <div className="mx-auto max-w-[1500px] px-4 py-5 sm:px-6 lg:px-8">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-[#0B3B70] to-[#062647] px-6 py-6 text-white shadow-lg sm:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.22em] text-amber-300">KIMO Employer Centre</p>
            <h1 className="mt-2 text-2xl font-black sm:text-3xl">Recruitment workspace</h1>
            <p className="mt-2 text-sm text-blue-100">
              Welcome, {profile.contact_name}. Manage your jobs and discover talent.
            </p>
          </div>
          <button
            onClick={() => { setTab("post"); setSuccess(""); setError(""); }}
            className="rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-black text-[#062647] shadow transition hover:bg-[#F5E8B5]"
          >
            + Post a Job
          </button>
        </header>

        <div className="mb-6 flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
          {menu.map((item) => (
            <button
              key={item.id}
              onClick={() => { setTab(item.id); setError(""); setSuccess(""); }}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition ${
                tab === item.id
                  ? "bg-[#0B3B70] text-white shadow"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}
        {success && (
          <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</div>
        )}

        {tab === "overview" && (
          <section>
            <div className="mb-6">
              <h2 className="text-2xl font-black text-[#062647]">Your hiring overview</h2>
              <p className="mt-1 text-sm text-slate-500">A live summary of your recruitment activity.</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              {[
                { label: "Total jobs", value: stats.total, icon: "▤" },
                { label: "Published jobs", value: stats.published, icon: "✓" },
                { label: "Awaiting review", value: stats.pending, icon: "◷" },
                { label: "Total applicants", value: stats.applicants, icon: "♙" },
                { label: "Applicants this week", value: stats.recent, icon: "↗" },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-500">{item.label}</span>
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-lg font-black text-[#0B3B70]">{item.icon}</span>
                  </div>
                  <p className="mt-4 text-3xl font-black tabular-nums text-[#062647]">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black text-[#062647]">Recent job postings</h3>
                    <p className="mt-1 text-xs text-slate-500">Your latest recruitment opportunities.</p>
                  </div>
                  <button onClick={() => setTab("jobs")} className="text-sm font-bold text-blue-800">View all →</button>
                </div>

                {jobs.length === 0 ? (
                  <EmptyState title="No jobs posted yet" text="Create your first job opportunity and start building your talent pipeline." action={() => setTab("post")} />
                ) : (
                  <div className="mt-5 divide-y divide-slate-100">
                    {jobs.slice(0, 5).map((job) => (
                      <div key={job.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                        <div>
                          <p className="font-bold text-slate-800">{job.title}</p>
                          <p className="mt-1 text-xs text-slate-500">{job.region === "rwanda" ? "Rwanda" : "Abroad"} · {job.city || job.country_code}</p>
                        </div>
                      <JobStatus published={job.published} deadline={job.deadline} now={now} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-black text-[#062647]">Recent applicants</h3>
                <p className="mt-1 text-xs text-slate-500">People who have applied to your jobs.</p>
                {applicants.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-3xl">♙</p>
                    <p className="mt-3 text-sm font-bold text-slate-700">No applicants yet</p>
                    <p className="mt-1 text-xs text-slate-500">Applicants will appear here when people apply.</p>
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    {
                    applicants.slice(0, 5).map((app) => (
                      <div key={app.id} className="rounded-xl bg-slate-50 p-3">
                        <p className="text-sm font-bold">{app.title}</p>
                        <p className="mt-1 text-xs text-slate-500">Applicant ID: {app.user_id.slice(0, 8)}…</p>
                        <p className="mt-1 text-xs text-slate-500">{new Date(app.applied_at).toLocaleDateString()}</p>
                      </div>
                    ))}
                    <button onClick={() => setTab("applicants")} className="text-sm font-bold text-blue-800">View all applicants →</button>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {tab === "jobs" && (
          <section>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black text-[#062647]">My Jobs</h2>
                <p className="mt-1 text-sm text-slate-500">Manage the opportunities posted by your account.</p>
              </div>
              <button onClick={() => setTab("post")} className="rounded-xl bg-[#0B3B70] px-5 py-3 text-sm font-bold text-white">+ Add new job</button>
            </div>

            {jobs.length === 0 ? (
              <EmptyState title="You have not posted any jobs" text="Your job postings will appear here after submission." action={() => setTab("post")} />
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-5 py-4">Job title</th>
                        <th className="px-5 py-4">Location</th>
                        <th className="px-5 py-4">Deadline</th>
                        <th className="px-5 py-4">Applicants</th>
                        <th className="px-5 py-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {jobs.map((job) => (
                        <tr key={job.id}>
                          <td className="px-5 py-4 font-bold text-slate-800">{job.title}</td>
                          <td className="px-5 py-4 text-slate-500">{job.city || job.country_code} · {job.region}</td>
                          <td className="px-5 py-4 text-slate-500">{new Date(job.deadline).toLocaleDateString()}</td>
                          <td className="px-5 py-4 font-bold">{applicants.filter((a) => a.ref === job.id).length}</td>
                          <td className="px-5 py-4"><JobStatus published={job.published} deadline={job.deadline} now={now} />npm run typecheck</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        )}

        {tab === "post" && (
          <section className="mx-auto max-w-4xl">
            <div className="mb-6">
              <h2 className="text-2xl font-black text-[#062647]">Post a new job</h2>
              <p className="mt-1 text-sm text-slate-500">Submit a vacancy for KIMO review before it goes live.</p>
            </div>

            <form onSubmit={submitJob} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelClass}>Job title *</label>
                  <input className={inputClass} required maxLength={150} value={jobForm.title} onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })} placeholder="e.g. Accountant, Software Developer" />
                </div>

                <div>
                  <label className={labelClass}>Job location *</label>
                  <select className={inputClass} value={jobForm.region} onChange={(e) => setJobForm({ ...jobForm, region: e.target.value as "rwanda" | "abroad", country_code: e.target.value === "rwanda" ? "RW" : "" })}>
                    <option value="rwanda">Rwanda</option>
                    <option value="abroad">Outside Rwanda</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Country code *</label>
                  <input className={inputClass} required maxLength={3} value={jobForm.country_code} onChange={(e) => setJobForm({ ...jobForm, country_code: e.target.value.toUpperCase() })} placeholder="RW, KE, AE..." />
                </div>

                <div>
                  <label className={labelClass}>City</label>
                  <input className={inputClass} value={jobForm.city} onChange={(e) => setJobForm({ ...jobForm, city: e.target.value })} placeholder="e.g. Kigali" />
                </div>

                <div>
                  <label className={labelClass}>Job category</label>
                  <input className={inputClass} value={jobForm.category} onChange={(e) => setJobForm({ ...jobForm, category: e.target.value })} placeholder="e.g. IT, Finance, Hospitality" />
                </div>

                <div>
                  <label className={labelClass}>Employment type *</label>
                  <select className={inputClass} value={jobForm.kind} onChange={(e) => setJobForm({ ...jobForm, kind: e.target.value })}>
                    <option>Full Time</option>
                    <option>Part Time</option>
                    <option>Contract</option>
                    <option>Temporary</option>
                    <option>Seasonal</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Salary / Benefits</label>
                  <input className={inputClass} value={jobForm.salary_label} onChange={(e) => setJobForm({ ...jobForm, salary_label: e.target.value })} placeholder="e.g. Negotiable" />
                </div>

                <div>
                  <label className={labelClass}>Application deadline *</label>
                  <input className={inputClass} type="date" required min={new Date().toISOString().slice(0, 10)} value={jobForm.deadline} onChange={(e) => setJobForm({ ...jobForm, deadline: e.target.value })} />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Job summary</label>
                  <textarea className={inputClass} rows={4} value={jobForm.summary} onChange={(e) => setJobForm({ ...jobForm, summary: e.target.value })} placeholder="Describe the opportunity and responsibilities..." />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Requirements</label>
                  <textarea className={inputClass} rows={5} value={jobForm.requirements} onChange={(e) => setJobForm({ ...jobForm, requirements: e.target.value })} placeholder="Qualifications, experience, skills and other requirements..." />
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                <strong>Important:</strong> Your job will first be reviewed by KIMO. It will only become visible to job seekers after approval.
              </div>

              <button disabled={saving} className="w-full rounded-xl bg-[#0B3B70] px-6 py-4 text-sm font-black text-white transition hover:bg-[#062647] disabled:opacity-60 sm:w-auto">
                {saving ? "Submitting..." : "Submit job for review →"}
              </button>
            </form>
          </section>
        )}

        {tab === "applicants" && (
          <section>
            <div className="mb-6">
              <h2 className="text-2xl font-black text-[#062647]">Applicants</h2>
              <p className="mt-1 text-sm text-slate-500">Applications received for your job postings.</p>
            </div>

            {applicants.length === 0 ? (
              <EmptyState title="No applicants yet" text="When candidates apply for your published jobs, their applications will appear here." />
            ) : (
              <div className="space-y-4">
                {applicants.map((app) => (
                  <article key={app.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-black text-[#062647]">{app.title}</h3>
                        <p className="mt-1 text-xs text-slate-500">Applicant reference: {app.user_id}</p>
                        <p className="mt-1 text-xs text-slate-500">Applied: {new Date(app.applied_at).toLocaleString()}</p>
                      </div>
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold capitalize text-blue-800">{app.status.replaceAll("_", " ")}</span>
                    </div>
                    {app.cover_letter && (
                      <div className="mt-4 rounded-xl bg-slate-50 p-4">
                        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Cover letter</p>
                        <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{app.cover_letter}</p>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === "profile" && (
          <section className="mx-auto max-w-4xl">
            <div className="mb-6">
              <h2 className="text-2xl font-black text-[#062647]">Company Profile</h2>
              <p className="mt-1 text-sm text-slate-500">Keep your employer contact and organisation information up to date.</p>
            </div>

            <form onSubmit={saveProfile} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
              <div className="grid gap-5 sm:grid-cols-2">
                {([
                  ["contact_name", "Contact person *"],
                  ["contact_email", "Contact email *"],
                  ["contact_phone", "Phone number *"],
                  ["company_name", "Company / Organisation name"],
                  ["country", "Country *"],
                  ["city", "City"],
                  ["address", "Address"],
                  ["website", "Website"],
                ] as const).map(([key, label]) => (
                  <div key={key}>
                    <label className={labelClass}>{label}</label>
                    <input
                      className={inputClass}
                      required={["contact_name", "contact_email", "contact_phone", "country"].includes(key)}
                      type={key === "contact_email" ? "email" : key === "website" ? "url" : "text"}
                      value={profileForm[key]}
                      onChange={(e) => setProfileForm({ ...profileForm, [key]: e.target.value })}
                    />
                  </div>
                ))}

                <div className="sm:col-span-2">
                  <label className={labelClass}>About your organisation</label>
                  <textarea className={inputClass} rows={5} value={profileForm.description} onChange={(e) => setProfileForm({ ...profileForm, description: e.target.value })} placeholder="Tell candidates about your organisation..." />
                </div>
              </div>

              <button disabled={saving} className="rounded-xl bg-[#0B3B70] px-6 py-3 font-bold text-white disabled:opacity-60">
                {saving ? "Saving..." : "Save profile changes"}
              </button>
            </form>
          </section>
        )}

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 py-5 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} KIMO Agency · Employer Centre</span>
          <span>Need assistance? <Link href="/contact" className="font-bold text-blue-800">Contact KIMO</Link></span>
        </footer>
      </div>
    </main>
  );
}
function JobStatus({
  published,
  deadline,
  now,
}: {
  published: boolean;
  deadline: string;
  now: number;
}) {
  const expired = now > 0 && new Date(deadline).getTime() < now;

  if (expired) {
    return <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">Closed</span>;
  }

  return published
    ? <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">Published</span>
    : <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">Awaiting review</span>;
}

function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-2xl text-blue-900">▤</div>
      <h3 className="mt-4 font-black text-[#062647]">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{text}</p>
      {action && (
        <button onClick={action} className="mt-5 rounded-xl bg-[#0B3B70] px-5 py-3 text-sm font-bold text-white">
          Get started
        </button>
      )}
    </div>
  );
}
