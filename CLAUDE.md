@AGENTS.md

# KIMO SAFARIS — notes for future sessions

- Product: study / work / visit / travel abroad and in Rwanda, for KIMO SAFARIS (Kigali). Competitor studied: ktatravelagency.rw (hero slider, 4 services, FAQ, partners, testimonials, contact form, WhatsApp float). We cover all of it, plus a boarding-pass planner, live destination clocks, scam checker, flight fare requests and Rwanda trips.
- Honesty rules: no invented phone numbers, prices, stats, partners or testimonials. Unknown facts are `null` in `src/content/site.ts` and render as "To add".
- Hosting: Cloudflare Workers via OpenNext. `npm run build` = full Cloudflare build (OpenNext calls `npx next build` itself, set in open-next.config.ts); deploy = `npx opennextjs-cloudflare deploy`. `cacheComponents` must stay **off** (requests hang in the Workers runtime).
- Brand (chosen 30 Nov 2026, see project doc claude/kimo-brand.md and canvas https://claude.ai/artifact/Efm3ZRF88aZijasr192ZSs): mark = K whose arm is a blue swoosh landing on the Destination Dot; suitcase app icon. Colours: Forest #2D6A4F (brand, buttons), Cream #FAF3E0 (warm grounds, bg-2), Cloud #F5F5F7 (page bg), Ink #1D1D1F, Silver #AAAAAA (lines only), Destination blue #007AFF (the dot, one accent; token --gold). A title's closing full stop renders blue (Words). Imigongo chevron pattern (.imigongo / .imigongo-light) on night tiles and footer. Tokens in `globals.css`.
- Component CSS lives in `@layer components` in `globals.css` so Tailwind utilities can override it.
- Personal data: forms collect only name, phone, optional email, plan details, with explicit consent. No document uploads until NCSA authorises storage abroad.
- Content files: `src/content/site.ts` (company, socials, memberships, offers), `tours.ts` (packages, price = written quote), `visas.ts` (visa types + official links; never claim visa-free).
- Supabase project `kimo-travel-agency`: `enquiries` (insert-only) and `reviews` (insert as pending; public reads approved only; staff approve in Table Editor). Migrations in `supabase/migrations/`.
- Competitor catalog: `docs/COMPETITORS.md`.
- Languages: English at `/`, French at `/fr`, Kinyarwanda at `/rw`. Pages live once in `src/app/(en)`; `src/app/(intl)/[lang]` re-uses them (two root layouts, `global-not-found.tsx` for unknown URLs). Visible text goes through `<T>{"English"}</T>` or `useT()`; links use `Link` / `useLocaleRouter` from `@/i18n/client` so visitors stay in their language. Phrasebooks: `src/i18n/fr.ts`, `src/i18n/rw.ts` (English sentence → translation; a missing line falls back to English). New text = add the English to the code and the two translations to the phrasebooks. Native speakers must review before launch.
- Photos: `public/photos/*-800.webp` / `*-1600.webp`, all free under the Unsplash License, credited in `src/content/photos.ts` (shown on slider and trip pages). Never use photos from competitors or Google Images. Replace with real KIMO photos (with permission) as they arrive.
- Money: tour prices are USD estimates (`from` in `tours.ts`: mid-range, 2 sharing, official 2026 permit/park fees), shown as "Est. from" in the visitor's currency (USD/RWF/EUR, rates + date in `src/lib/currency.ts`). The written quote is always the price that counts.
- Workflow: build on a preview branch, show screenshots, merge to `main` only when the user says "apply".
