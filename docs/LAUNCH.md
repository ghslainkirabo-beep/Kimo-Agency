# Launch checklist — KIMO SAFARIS website

Plain steps, in order. ☐ = to do.

## 1. Fill the company facts (5 minutes)
☐ Open `src/content/site.ts` and fill: phone, WhatsApp (digits only, e.g. 250788000000), email, office address, opening hours, social links.
☐ Leave `licence` empty until MIFOTRA confirms the licence for jobs abroad.

## 2. Supabase (10 minutes)
☐ Supabase → your project → SQL Editor → paste `supabase/migrations/0001_enquiries.sql` → Run.
☐ Project Settings → API: copy the **Project URL** and the **publishable (anon) key**. Never copy the service-role/secret key anywhere.

## 3. Cloudflare (15 minutes)
☐ Cloudflare dashboard → Workers & Pages → Create → **Import a repository** → GitHub → `Kimo-Agency`.
☐ Build command: `npx opennextjs-cloudflare build` · Deploy command: `npx opennextjs-cloudflare deploy`.
☐ Settings → Variables: add `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`.
☐ Settings → Domains & Routes → add your **.com** domain (and `www`). If the domain is bought elsewhere, move its nameservers to Cloudflare first.
☐ Every push to `main` now deploys with no downtime.

## 4. Law (start now, runs in the background)
☐ **NCSA registration as data controller** (dpo.gov.rw) — our forms collect names and phone numbers, so file this before or at launch. Mention that data is stored with Supabase/Cloudflare outside Rwanda and ask for the authorisation for storage abroad.
☐ Name the **Data Protection Officer**, then update `/privacy` (still marked Draft).
☐ Ask **MIFOTRA** in writing what licence KIMO SAFARIS needs for jobs abroad.
☐ Not needed yet: passport/diploma uploads (Document Vault) — they stay switched off until NCSA approves storage abroad.

## 5. Before going public
☐ Test on real phones (Android, iPhone, a cheap phone on 3G), light and dark.
☐ Send a test enquiry from every form and see it arrive in Supabase.
☐ A Kinyarwanda and a French speaker read the pages once translations are added.
☐ Watch the site closely for 48 hours after launch.
