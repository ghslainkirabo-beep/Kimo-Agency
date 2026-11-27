@AGENTS.md

# KIMO SAFARIS — notes for future sessions

- Product: study / work / visit / travel abroad and in Rwanda, for KIMO SAFARIS (Kigali). Competitor studied: ktatravelagency.rw (hero slider, 4 services, FAQ, partners, testimonials, contact form, WhatsApp float). We cover all of it, plus a boarding-pass planner, live destination clocks, scam checker, flight fare requests and Rwanda trips.
- Honesty rules: no invented phone numbers, prices, stats, partners or testimonials. Unknown facts are `null` in `src/content/site.ts` and render as "To add".
- Hosting: Cloudflare Workers via OpenNext. `npm run build` = full Cloudflare build (OpenNext calls `npx next build` itself, set in open-next.config.ts); deploy = `npx opennextjs-cloudflare deploy`. `cacheComponents` must stay **off** (requests hang in the Workers runtime).
- Colours: Earthy Minimal (forest #2E3A2F primary, sage #6B7F5B, sand #D9C9B2, terracotta #C96F4F accent, cream #F8F6EE background) + Apple Modern (#1D1D1F ink, #F5F5F7 surfaces, #AAAAAA muted, #007AFF links/focus). Tokens in `globals.css`.
- Component CSS lives in `@layer components` in `globals.css` so Tailwind utilities can override it.
- Personal data: forms collect only name, phone, optional email, plan details, with explicit consent. No document uploads until NCSA authorises storage abroad.
- Content files: `src/content/site.ts` (company, socials, memberships, offers), `tours.ts` (packages, price = written quote), `visas.ts` (visa types + official links; never claim visa-free).
- Supabase project `kimo-travel-agency`: `enquiries` (insert-only) and `reviews` (insert as pending; public reads approved only; staff approve in Table Editor). Migrations in `supabase/migrations/`.
- Competitor catalog: `docs/COMPETITORS.md`.
- Workflow: build on a preview branch, show screenshots, merge to `main` only when the user says "apply".
