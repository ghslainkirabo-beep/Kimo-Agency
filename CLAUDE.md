@AGENTS.md

# KIMO SAFARIS — notes for future sessions

- Product: study / work / visit / travel abroad and in Rwanda, for KIMO SAFARIS (Kigali). Competitor studied: ktatravelagency.rw (hero slider, 4 services, FAQ, partners, testimonials, contact form, WhatsApp float). We cover all of it, plus a boarding-pass planner, live destination clocks, scam checker, flight fare requests and Rwanda trips.
- Honesty rules: no invented phone numbers, prices, stats, partners or testimonials. Unknown facts are `null` in `src/content/site.ts` and render as "To add".
- Hosting: Cloudflare Workers via OpenNext. `cacheComponents` must stay **off** (requests hang in the Workers runtime).
- Component CSS lives in `@layer components` in `globals.css` so Tailwind utilities can override it.
- Personal data: forms collect only name, phone, optional email, plan details, with explicit consent. No document uploads until NCSA authorises storage abroad.
- Workflow: build on a preview branch, show screenshots, merge to `main` only when the user says "apply".
