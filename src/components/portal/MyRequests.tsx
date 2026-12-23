"use client";
import { useEffect, useState } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { supa, useAccount } from "@/lib/supabase";
import { haptic } from "@/lib/haptics";
import { sendEnquiry } from "@/lib/enquiry";
import { planIsFinal, planProgress, planStatusClientLabel, planTime } from "@/lib/planProgress";

export type MyRequest = {
  id: number; ref: string | null; kind: string; purpose: string | null; destination: string | null; travel_month: string | null;
  message: string | null; status: "new" | "contacted" | "in-progress" | "offer" | "served" | "not-served" | "closed";
  reply: string | null; replied_at: string | null; replied_by: string | null; created_at: string; source: string | null;
  contacted_at?: string | null; in_progress_at?: string | null; offer_at?: string | null;
  served_at?: string | null; not_served_at?: string | null; closed_at?: string | null;
};

const PURPOSE: Record<string, string> = { "job-rw": "Job in Rwanda", study: "Study", work: "Work", visit: "Visit", travel: "Travel", live: "Live", flight: "Flight", contact: "General question", plan: "Journey plan", review: "Review", "safety-report": "Safety report" };

const fmt = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });
const when = (iso: string) => fmt.format(new Date(iso));

/** My requests: every plan or question sent from this account, with its 5 steps, step times, KIMO's reply and the final result. */
export function MyRequests({ requests, reload, onPlan }: { requests: MyRequest[]; reload: () => void; onPlan: () => void }) {
  const tx = useT();
  const user = useAccount();
  const [busy, setBusy] = useState<number | null>(null);
  const [replying, setReplying] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [replyRef, setReplyRef] = useState<string | null>(null);
  const [profile, setProfile] = useState<{ name: string; phone: string; email: string } | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    supa().from("jobseeker_profiles").select("full_name,phone").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      setProfile({ name: data?.full_name || user.email?.split("@")[0] || "Account holder", phone: data?.phone || "", email: user.email || "" });
    });
  }, [user]);

  // A fresh look at the requests when the person comes back to this tab or window.
  useEffect(() => {
    const refresh = () => { if (document.visibilityState !== "hidden") reload(); };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, [reload]);

  const close = async (id: number) => {
    setBusy(id);
    const { error } = await supa().rpc("close_my_enquiry", { p_id: id });
    setBusy(null);
    haptic(error ? "error" : "success");
    if (!error) reload();
  };

  const sendReply = async (r: MyRequest) => {
    if (!replyText.trim()) return;
    setSending(true);
    const res = await sendEnquiry({
      kind: "contact",
      purpose: "contact",
      name: profile?.name || "Account holder",
      phone: profile?.phone || "000000000",
      email: profile?.email,
      message: `Reply to KIMO ref ${r.ref ?? r.id}: ${replyText.trim()}`,
      consent: true,
    });
    setSending(false);
    if (res.ok) {
      setReplyRef(res.ref);
      setReplyText("");
      setReplying(null);
      haptic("success");
      reload();
    } else {
      haptic("error");
      alert(res.error);
    }
  };

  return (
    <section className="pt-glass pt-card pt-rooms lg:col-span-2">
      <div className="pt-roomhead">
        <span className="pt-roomic"><Icon name="clock" size={20} /></span>
        <div className="min-w-0">
          <h2 className="pt-h"><T>{"My requests"}</T></h2>
          <p className="pt-sub"><T>{"Every plan or question you sent to KIMO, and where it stands now. KIMO replies here in your account."}</T></p>
        </div>
      </div>
      {replyRef && <p className="pt-reqwait"><Icon name="check" size={12} /><T vars={{ r: replyRef }}>{`Your reply was sent. Reference: {r}.`}</T></p>}
      {requests.length === 0 ? (
        <div className="pt-empty">
          <Icon name="doc" size={26} />
          <p className="pt-empty-h"><T>{"No request yet."}</T></p>
          <p className="pt-sub"><T>{"Send your plan. You see every step here: received, contacted, in progress and closed."}</T></p>
          <button type="button" className="pt-btn mt-2" data-haptic onClick={onPlan}><T>{"Send my plan"}</T><Icon name="arrow" size={16} /></button>
        </div>
      ) : (
        <ul className="pt-reqs">
          {requests.map((r) => {
            const prog = planProgress(r);
            return (
              <li key={r.id} className="pt-reqcard" data-result={prog.final ?? undefined}>
                <div className="pt-reqhead">
                  <div className="min-w-0">
                    <p className="pt-app-h">{tx(PURPOSE[r.purpose ?? r.kind] ?? r.kind)}{r.destination ? ` · ${r.destination}` : ""}</p>
                    <p className="pt-app-sub">
                      {r.ref ?? `#${r.id}`} · <T>{"Sent"}</T> {when(r.created_at)}{r.travel_month ? ` · ${r.travel_month}` : ""}
                    </p>
                  </div>
                  <span className="pt-status" data-s={r.status === "closed" || r.status === "not-served" ? "withdrawn" : r.status === "new" ? "submitted" : "progress"} data-result={prog.final ?? undefined}>
                    <Icon name={r.status === "served" || r.status === "closed" ? "check" : r.status === "not-served" ? "x" : "clock"} size={11} /><T>{planStatusClientLabel(r.status)}</T>
                  </span>
                </div>
                {r.message && <p className="pt-reqmsg">{r.message}</p>}
                <ol className="pt-reqtrack" aria-label={tx("Progress")}>
                  {prog.steps.map((s, n) => (
                    <li key={s.key} data-on={s.done || undefined} data-now={s.now || undefined} data-result={n === prog.steps.length - 1 ? prog.final ?? undefined : undefined}>
                      <span className="pt-reqdot" /><span><T>{s.label}</T></span>
                      {s.at && <time className="pt-reqtime tnum" dateTime={s.at}>{planTime(s.at)}</time>}
                    </li>
                  ))}
                </ol>
                {(prog.final === "served" || prog.final === "not-served") && (
                  <div className="pt-reqresult" data-result={prog.final} role="status">
                    <span className="pt-reqresult-ic"><Icon name={prog.final === "served" ? "check" : "x"} size={16} strokeWidth={2.6} /></span>
                    <div>
                      <b><T>{prog.final === "served" ? "Result: Served" : "Result: Not served"}</T></b>
                      <p><T>{prog.final === "served" ? "KIMO served your request. Read the reply below." : "KIMO could not serve this request. Read the reply below."}</T></p>
                    </div>
                  </div>
                )}
                {r.reply ? (
                  <div className="pt-reqreply" role="note">
                    <p className="pt-tl"><Icon name="chat" size={13} /> <T>{"KIMO reply"}</T>{r.replied_by ? ` · ${r.replied_by}` : ""}{r.replied_at ? ` · ${when(r.replied_at)}` : ""}</p>
                    <p className="whitespace-pre-wrap">{r.reply}</p>
                    {r.status !== "closed" && !planIsFinal(r.status) && (
                      <div className="pt-reqacts" style={{ marginTop: ".5rem" }}>
                        {replying === r.id ? (
                          <div style={{ display: "grid", gap: ".4rem", width: "100%" }}>
                            <textarea className="pt-mini" style={{ width: "100%", minHeight: "3.5rem", padding: ".5rem", borderRadius: "10px", border: "1px solid rgb(141 187 221 / .3)", background: "rgb(255 255 255 / .08)", color: "inherit" }} value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder={tx("Write your reply to KIMO…")} />
                            <div style={{ display: "flex", gap: ".4rem", justifyContent: "flex-end" }}>
                              <button type="button" className="pt-mini" onClick={() => { setReplying(null); setReplyText(""); }}><T>{"Cancel"}</T></button>
                              <button type="button" className="pt-btn" disabled={sending || !replyText.trim()} onClick={() => void sendReply(r)}><T>{sending ? "Sending…" : "Send reply"}</T><Icon name="arrow" size={14} /></button>
                            </div>
                          </div>
                        ) : (
                          <button type="button" className="pt-mini" data-haptic onClick={() => { setReplying(r.id); setReplyText(""); }}><Icon name="chat" size={13} /><T>{"Reply to KIMO"}</T></button>
                        )}
                      </div>
                    )}
                  </div>
                ) : r.status === "closed" ? (
                  <p className="pt-reqwait"><Icon name="check" size={12} /><T>{"This request is closed."}</T></p>
                ) : (
                  <p className="pt-reqwait"><Icon name="clock" size={12} /><T>{"An advisor is looking at your request. The reply will appear here."}</T></p>
                )}
                {!planIsFinal(r.status) && (
                  <div className="pt-reqacts">
                    <button type="button" className="pt-mini" disabled={busy === r.id} data-haptic onClick={() => void close(r.id)}><T>{busy === r.id ? "Closing…" : "Close this request"}</T></button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
