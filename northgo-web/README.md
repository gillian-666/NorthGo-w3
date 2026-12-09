# Northgo Web

Next.js rebuild of [northgo.com](https://www.northgo.com/) (marketing site): App Router, `next-intl` (en / zh-tw / ja / vi), Sanity-ready CMS schemas, Leaflet locations map, and structured enquire API.

## Quick start

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Local development (`next dev` with the D1 binding) |
| `npm run build` | Production Next.js build |
| `npm run lint` | ESLint |
| `npm run db:migrate:local` | Apply SQL migrations to local D1 |
| `npm run db:migrate:remote` | Apply SQL migrations to remote D1 |
| `npm run preview` | OpenNext build + local Workers preview |
| `npm run deploy` | OpenNext build + deploy to Cloudflare Workers |

## Content

- UI chrome: `messages/*.json`
- Page copy / services / legal / offices: `src/content/*` (works offline without Sanity)
- CMS schemas: `sanity/schemas/*` — connect via `.env.local` then open `/studio`
- Admin console: `/admin/login` (set `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`)

## Admin

1. Copy `.env.example` → `.env.local` and set the three `ADMIN_*` values.
2. For Workers preview and deploy, put the same runtime secrets in `northgo-web/.dev.vars` (gitignored). Do not commit that file.
3. Run `npm run db:migrate:local` once so local D1 has the enquiry and admin tables.
4. Run `npm run dev` and open [http://localhost:3000/admin/login](http://localhost:3000/admin/login).
5. Use **詢問管理** (`/admin/enquiries`) to filter, edit, annotate, change status, or delete front-end contact submissions.
6. Open `/studio` for Sanity CMS when configured.

Enquiries and admin users are stored in D1 when the `DB` binding is present. `npm run dev` loads that binding through OpenNext. If the binding is missing, those writes fall back to `data/*.json` so local work can continue.

## Cloudflare (Workers + D1)

Production hosting is Cloudflare Workers. D1 database `northgo-enquiries` is bound as `DB` in `wrangler.jsonc`. Pushing `main` runs [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml): install, `wrangler d1 migrations apply northgo-enquiries --remote`, then `npm run deploy`.

The first deploy uses the `workers.dev` hostname. Attaching `www.northgo.com` is a later DNS change.

Non-secret runtime values live in `wrangler.jsonc` `vars` (`ENQUIRE_TO_EMAIL`, `ENQUIRE_FROM_EMAIL`, `ADMIN_USERNAME`).

Worker secrets (set once; they are not in git):

```bash
npx wrangler login
npx wrangler secret put ADMIN_SESSION_SECRET
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put SANITY_API_READ_TOKEN
```

GitHub Actions needs repository secrets `CLOUDFLARE_API_TOKEN` (Workers and D1 edit) and `CLOUDFLARE_ACCOUNT_ID`. Optional repository variables, read at build time: `NEXT_PUBLIC_SITE_URL` (defaults to `https://www.northgo.com`), `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET`, `NEXT_PUBLIC_GA_ID`.

Legacy legal paths (`/privacy-policy`, `/terms`, `/cookie-policy`, `/disclaimer`, plus `en` / `zh-tw` / `ja` / `vi`) redirect to `/{locale}/legal/*`. Unprefixed `/legal/*` redirects to the English page. The site has no next-intl middleware, so legal pages are only served with a locale prefix.

## Launch checklist

1. Set `NEXT_PUBLIC_SITE_URL`, Resend, admin, and Sanity values as Worker secrets or Actions variables.
2. Deploy with `npm run deploy` or the GitHub Actions workflow. Confirm `/sitemap.xml`, `/robots.txt`, a contact submission in D1, and `/admin/login`.
3. When ready, attach `www.northgo.com` to the Worker. Do not switch DNS until that hostname is serving the site.
4. Submit the sitemap in Google Search Console; add `NEXT_PUBLIC_GA_ID` if needed.
5. Hide social links until real URLs exist (already omitted).

## Prototype reference

Sibling HTML IA prototypes live in the parent folder (`sitemap.html`, `locations-map.html`).
