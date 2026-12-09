# Launch & cutover checklist

Production is Cloudflare Workers plus D1 (`northgo-enquiries`, binding `DB`). The GitHub Actions workflow [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) applies remote migrations and runs `npm run deploy`.

## Before DNS switch

- [ ] `npm run preview` succeeds locally (OpenNext build on the Workers runtime)
- [ ] GitHub secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`
- [ ] Worker secrets: `ADMIN_SESSION_SECRET`, `ADMIN_PASSWORD`, `RESEND_API_KEY`, `SANITY_API_READ_TOKEN`
- [ ] Optional Actions variables: `NEXT_PUBLIC_SITE_URL`, Sanity project id / dataset, `NEXT_PUBLIC_GA_ID`
- [ ] Remote migrations applied (`npm run db:migrate:remote` or the deploy workflow)
- [ ] Spot-check EN / ZH-TW / JA / VI home, services, contact form, locations map
- [ ] Confirm a contact submission is a row in D1, not only a local JSON file
- [ ] Confirm `/admin/login` on the Worker (password hashing runs under `nodejs_compat`)
- [ ] Confirm `/sitemap.xml` and `/robots.txt`
- [ ] Confirm `/news` is 200 (empty state OK)
- [ ] Confirm legal pages have no `[Your Jurisdiction]` placeholders
- [ ] Confirm `/privacy-policy` redirects to `/en/legal/privacy-policy`, and `/{zh-tw|ja|vi}/privacy-policy` redirects to the same locale under `/legal/`

## DNS / hosting

1. Deploy `northgo-web` to Cloudflare Workers (`npm run deploy` or push to `main`).
2. Smoke-test the `workers.dev` URL before any DNS change.
3. Add `www.northgo.com` and the apex as Worker custom domains when the zone is on Cloudflare.
4. Lower TTL on current Webflow DNS records a day ahead.
5. Point DNS at the Worker; keep the Webflow project as fallback until SEO settles.
6. Legacy legal 301s are in `next.config.ts`, not a host-specific config file.

## Search & analytics

- [ ] Google Search Console: add property, submit `https://www.northgo.com/sitemap.xml`
- [ ] Set `NEXT_PUBLIC_GA_ID` (or replace with Plausible) after cutover
- [ ] Monitor 404s for `/news` and locale prefixes for 1–2 weeks

## Content ops

- Local typed content in `src/content` ships fully translated for launch.
- When Sanity is connected, migrate offices / posts / services; keep file content as fallback via `isSanityConfigured()`.
