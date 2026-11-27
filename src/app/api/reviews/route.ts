const SERVICES = ["study", "work", "visa", "flight", "tour", "other"];
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : undefined);
const cfg = () => ({ url: process.env.SUPABASE_URL, key: process.env.SUPABASE_PUBLISHABLE_KEY });

export const dynamic = "force-dynamic";

/** Approved reviews only (Row Level Security enforces it too). */
export async function GET(req: Request) {
  const { url, key } = cfg();
  if (!url || !key) return Response.json({ reviews: [] });
  const topic = new URL(req.url).searchParams.get("topic");
  const filter = topic && /^[a-z0-9-]{1,80}$/.test(topic) ? `&topic=eq.${topic}` : "";
  const r = await fetch(`${url}/rest/v1/reviews?select=id,name,country,service,rating,body,created_at,topic&status=eq.approved${filter}&order=created_at.desc&limit=24`, {
    headers: { apikey: key, authorization: `Bearer ${key}` },
  });
  const reviews = r.ok ? await r.json() : [];
  return Response.json({ reviews }, { headers: { "cache-control": "public, max-age=60" } });
}

export async function POST(req: Request) {
  const { url, key } = cfg();
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return Response.json({ error: "Bad request" }, { status: 400 }); }
  if (b.website) return Response.json({ ok: true });
  const name = clean(b.name, 80), body = clean(b.body, 1200), service = clean(b.service, 10);
  const rating = Number(b.rating);
  if (!name || !body || body.length < 20) return Response.json({ error: "Please add your name and at least a few sentences." }, { status: 400 });
  if (!service || !SERVICES.includes(service)) return Response.json({ error: "Please choose the service." }, { status: 400 });
  if (!(rating >= 1 && rating <= 5)) return Response.json({ error: "Please choose a rating." }, { status: 400 });
  if (b.consent !== true) return Response.json({ error: "Please agree to publish your review." }, { status: 400 });
  if (!url || !key) return Response.json({ error: "Reviews are not switched on yet." }, { status: 503 });
  const r = await fetch(`${url}/rest/v1/reviews`, {
    method: "POST",
    headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json", prefer: "return=minimal" },
    body: JSON.stringify({ name, country: clean(b.country, 60), service, rating, body, phone: clean(b.phone, 40), topic: clean(b.topic, 80) || null, consent_at: new Date().toISOString() }),
  });
  if (!r.ok) return Response.json({ error: "Could not send your review. Please try again." }, { status: 502 });
  return Response.json({ ok: true });
}
