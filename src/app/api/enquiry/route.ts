import type { Enquiry } from "@/lib/enquiry";

const KINDS = ["plan", "flight", "contact", "safety-report"];
const clean = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : undefined);

function ref() {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "KS-";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  for (const b of bytes) s += a[b % a.length];
  return s;
}

export async function POST(req: Request) {
  let body: Partial<Enquiry>;
  try { body = await req.json(); } catch { return Response.json({ error: "Bad request" }, { status: 400 }); }

  if (body.website) return Response.json({ ref: ref() }); // bot: pretend success, store nothing
  const name = clean(body.name, 120), phone = clean(body.phone, 40);
  if (!body.kind || !KINDS.includes(body.kind)) return Response.json({ error: "Unknown request type." }, { status: 400 });
  if (!name || !phone) return Response.json({ error: "Please add your name and phone number." }, { status: 400 });
  if (body.consent !== true) return Response.json({ error: "Please accept the privacy notice so we can contact you." }, { status: 400 });

  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    return Response.json({ error: "Online sending is not switched on yet — please call or message us." }, { status: 503 });
  }

  // Signed-in person: link the request to their account, so it shows in "My requests" with its progress.
  const auth = req.headers.get("authorization") ?? "";
  let userId: string | undefined;
  if (auth.startsWith("Bearer ")) {
    try {
      const ur = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, authorization: auth } });
      if (ur.ok) { const u = (await ur.json()) as { id?: string }; if (u?.id) userId = u.id; }
    } catch {}
  }

  const row = {
    ref: ref(),
    kind: body.kind,
    purpose: clean(body.purpose, 20),
    destination: clean(body.destination, 60),
    travel_month: clean(body.travel_month, 20),
    name, phone,
    email: clean(body.email, 160),
    contact_via: clean(body.contact_via, 20),
    message: clean(body.message, 2000),
    details: body.details && typeof body.details === "object" ? body.details : null,
    consent_at: new Date().toISOString(),
    source: "website",
    user_id: userId,
  };

  // Insert-only. A visitor (anon key) can add a row but never read any back; a signed-in person can add
  // only rows tied to their own account (row-level security).
  const r = await fetch(`${url}/rest/v1/enquiries`, {
    method: "POST",
    headers: { apikey: key, authorization: userId ? auth : `Bearer ${key}`, "content-type": "application/json", prefer: "return=minimal" },
    body: JSON.stringify(row),
  });
  if (!r.ok) return Response.json({ error: "We could not save your request. Please try again or message us." }, { status: 502 });
  return Response.json({ ref: row.ref });
}
