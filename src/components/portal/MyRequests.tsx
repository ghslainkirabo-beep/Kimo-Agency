"use client";
import { useState } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { supa } from "@/lib/supabase";
import { haptic } from "@/lib/haptics";

export type MyRequest = {
  id: number; ref: string | null; kind: string; purpose: string | null; destination: string | null; travel_month: string | null;
  message: string | null; status: "new" | "contacted" | "in-progress" | "closed";
  reply: string | null; replied_at: string | null; replied_by: string | null; created_at: string; source: string | null;
};

const PURPOSE: Record<string, string> = { "job-rw": "Job in Rwanda", study: "Study", work: "Work", visit: "Visit", travel: "Travel", live: "Live", flight: "Flight", contact: "General question", plan: "Journey plan", review: "Review", "safety-report": "Safety report" };
const STEPS = ["Received", "Contacted", "In progress", "Closed"];
const stepIndex = (s: MyRequest["status"]) => (s === "new" ? 0 : s === "contacted" ? 1 : s === "in-progress" ? 2 : 3);

const fmt = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });
const when = (iso: string) => fmt.format(new Date(iso));

/** My requests: every plan or question sent from this account, with its progress and KIMO's reply. */
export function MyRequests({ requests, reload, onPlan }: { requests: MyRequest[]; reload: () => void; onPlan: () => void }) {
  const tx = useT();
  const [busy, setBusy] = useState<number | null>(null);
  const close = async (id: number) => {
    setBusy(id);
    const { error } = await supa().rpc("close_my_enquiry", { p_id: id });
    setBusy(null);
    haptic(error ? "error" : "success");
    if (!error) reload();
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
            const i = stepIndex(r.status);
            return (
              <li key={r.id} className="pt-reqcard">
                <div className="pt-reqhead">
                  <div className="min-w-0">
                    <p className="pt-app-h">{tx(PURPOSE[r.purpose ?? r.kind] ?? r.kind)}{r.destination ? ` · ${r.destination}` : ""}</p>
                    <p className="pt-app-sub">
                      {r.ref ?? `#${r.id}`} · <T>{"Sent"}</T> {when(r.created_at)}{r.travel_month ? ` · ${r.travel_month}` : ""}
                    </p>
                  </div>
                  <span className="pt-status" data-s={r.status === "closed" ? "withdrawn" : r.status === "new" ? "submitted" : "progress"}>
                    <Icon name={r.status === "closed" ? "check" : "clock"} size={11} /><T>{r.status === "new" ? "Received" : r.status === "contacted" ? "Contacted" : r.status === "in-progress" ? "In progress" : "Closed"}</T>
                  </span>
                </div>
                {r.message && <p className="pt-reqmsg">{r.message}</p>}
                <ol className="pt-reqtrack" aria-label={tx("Progress")}>
                  {STEPS.map((s, n) => (
                    <li key={s} data-on={n <= i || undefined} data-now={n === i || undefined}><span className="pt-reqdot" /><span><T>{s}</T></span></li>
                  ))}
                </ol>
                {r.reply ? (
                  <div className="pt-reqreply" role="note">
                    <p className="pt-tl"><Icon name="chat" size={13} /> <T>{"KIMO reply"}</T>{r.replied_by ? ` · ${r.replied_by}` : ""}{r.replied_at ? ` · ${when(r.replied_at)}` : ""}</p>
                    <p className="whitespace-pre-wrap">{r.reply}</p>
                  </div>
                ) : r.status === "closed" ? (
                  <p className="pt-reqwait"><Icon name="check" size={12} /><T>{"This request is closed."}</T></p>
                ) : (
                  <p className="pt-reqwait"><Icon name="clock" size={12} /><T>{"An advisor is looking at your request. The reply will appear here."}</T></p>
                )}
                {r.status !== "closed" && (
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
