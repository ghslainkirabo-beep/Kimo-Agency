import { supa } from "./supabase";

export type EnquiryKind = "plan" | "flight" | "contact" | "safety-report";

export type Enquiry = {
  kind: EnquiryKind;
  purpose?: string;
  destination?: string;
  travel_month?: string;
  name: string;
  phone: string;
  email?: string;
  contact_via?: string;
  message?: string;
  details?: Record<string, string | number>;
  consent: boolean;
  website?: string; // honeypot — real people leave it empty
};

/** Sends an enquiry. Returns a reference, or null when saving online is not set up yet. */
export async function sendEnquiry(e: Enquiry): Promise<{ ok: true; ref: string } | { ok: false; error: string }> {
  try {
    // When the person is signed in, the request is linked to their account so they can follow it in "My requests".
    let token = "";
    try { token = (await supa().auth.getSession()).data.session?.access_token ?? ""; } catch {}
    const r = await fetch("/api/enquiry", {
      method: "POST",
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(e),
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.ref) return { ok: true, ref: j.ref };
    return { ok: false, error: j.error ?? "Could not send right now." };
  } catch {
    return { ok: false, error: "You seem to be offline. Try again when connected." };
  }
}
