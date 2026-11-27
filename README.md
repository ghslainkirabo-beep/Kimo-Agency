# KIMO SAFARIS — website

Study, work, visit and travel — from Rwanda to the world.

- **Stack:** Next.js 16 (App Router, TypeScript) · Tailwind CSS 4 · Geist · deployed to **Cloudflare Workers** with the OpenNext adapter · enquiries saved in **Supabase** (Postgres).
- **Company facts** (phone, WhatsApp, email, address, hours, licence): `src/content/site.ts`. Anything left `null` shows on the site as a gold **"To add"** chip — we never publish invented details.

## Run locally

```bash
npm install
npm run dev          # http://localhost:3000
npm run preview      # production build in the Cloudflare runtime (wrangler)
```

## Deploy

Pushing to `main` deploys automatically once the repository is connected in Cloudflare (Workers & Pages → Create → Import a repository). Build command `npx opennextjs-cloudflare build`, deploy command `npx opennextjs-cloudflare deploy`. See `docs/LAUNCH.md`.

## Pages

`/` home with the boarding-pass planner · `/study` · `/work` · `/visas` · `/travel` (flight fare request, stays, Rwanda trips, extras) · `/safety` (scam checker + report) · `/plan` (4-step journey form) · `/contact` · `/privacy` (draft).

## Enquiries

`POST /api/enquiry` → Supabase table `enquiries` (SQL in `supabase/migrations/0001_enquiries.sql`). The website key can only **add** rows, never read them. Without the two variables below the forms say so honestly and offer WhatsApp/contact instead.

| Variable | Where | Secret? |
|---|---|---|
| `SUPABASE_URL` | `wrangler.jsonc` → vars (project kimo-travel-agency) | No |
| `SUPABASE_PUBLISHABLE_KEY` | same | No (public key, insert-only by RLS) |
