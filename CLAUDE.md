@AGENTS.md

# KIMO SAFARIS — notes for future sessions

- Product: study / work / visit / travel abroad and in Rwanda, for KIMO SAFARIS (Kigali). Competitor studied: ktatravelagency.rw (hero slider, 4 services, FAQ, partners, testimonials, contact form, WhatsApp float). We cover all of it, plus a boarding-pass planner, live destination clocks, scam checker, flight fare requests and Rwanda trips.
- Honesty rules: no invented phone numbers, prices, stats, partners or testimonials. Unknown facts are `null` in `src/content/site.ts` and render as "To add".
- Hosting: Cloudflare Workers via OpenNext. `npm run build` = full Cloudflare build (OpenNext calls `npx next build` itself, set in open-next.config.ts); deploy = `npx opennextjs-cloudflare deploy`. `cacheComponents` must stay **off** (requests hang in the Workers runtime).
- Logo (chosen 30 Nov 2026, project doc claude/kimo-brand.md, canvas https://claude.ai/artifact/Efm3ZRF88aZijasr192ZSs): K whose arm is a blue swoosh landing on a dot; suitcase app icon (public/icon.svg, icon-192/512, apple-touch-icon). A title's closing full stop takes the accent (Words). Imigongo chevrons (.imigongo / .imigongo-light) on night tiles and footer. The user keeps the site palette below unchanged — do not alter it.
- Colours: Earthy Minimal (forest #2E3A2F primary, sage #6B7F5B, sand #D9C9B2, terracotta #C96F4F accent, cream #F8F6EE background) + Apple Modern (#1D1D1F ink, #F5F5F7 surfaces, #AAAAAA muted, #007AFF links/focus). Tokens in `globals.css`.
- Component CSS lives in `@layer components` in `globals.css` so Tailwind utilities can override it.
- Personal data: forms collect only name, phone, optional email, plan details, with explicit consent. No document uploads until NCSA authorises storage abroad.
- Content files: `src/content/site.ts` (company, socials, memberships, offers), `tours.ts` (packages, price = written quote), `visas.ts` (visa types + official links; never claim visa-free).
- Supabase project `kimo-travel-agency`: `enquiries` (insert-only) and `reviews` (insert as pending; public reads approved only; staff approve in Table Editor). Migrations in `supabase/migrations/`.
- Competitor catalog: `docs/COMPETITORS.md`.
- Languages: English at `/`, French at `/fr`, Kinyarwanda at `/rw`. Pages live once in `src/app/(en)`; `src/app/(intl)/[lang]` re-uses them (two root layouts, `global-not-found.tsx` for unknown URLs). Visible text goes through `<T>{"English"}</T>` or `useT()`; links use `Link` / `useLocaleRouter` from `@/i18n/client` so visitors stay in their language. Phrasebooks: `src/i18n/fr.ts`, `src/i18n/rw.ts` (English sentence → translation; a missing line falls back to English). New text = add the English to the code and the two translations to the phrasebooks. Native speakers must review before launch.
- Photos: `public/photos/*-800.webp` / `*-1600.webp`, all free under the Unsplash License, credited in `src/content/photos.ts` (credit labels hidden on the site since 30 Nov 2026: `SHOW_CREDITS` in Photo.tsx). Never use photos from competitors or Google Images. Replace with real KIMO photos (with permission) as they arrive.
- Money: tour prices are USD estimates (`from` in `tours.ts`: mid-range, 2 sharing, official 2026 permit/park fees), shown as "Est. from" in the visitor's currency (USD/RWF/EUR, rates + date in `src/lib/currency.ts`). The written quote is always the price that counts.
- Workflow: build on a preview branch, show screenshots, merge to `main` only when the user says "apply".
- Speed rule (30 Nov 2026, user): reply fast but accurate and complete. After "apply", merge + push and answer at once; do not wait for the deploy or rerun long checks.
- Rule (30 Nov 2026, user): "I like the whole site." From now on, only update and add. Never remove, redesign or restyle anything that already exists unless the user asks for that specific change.
- Photo rule (1 Dec 2026, user): photos must be visible as backgrounds, sharp, "cute and stunning" everywhere they appear — but body text always stays readable (glow/fade under text, never a dark photo straight behind words).
