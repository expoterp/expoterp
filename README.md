# Lessa Shaghal

**No age limit. Just ability.**

Lessa Shaghal is a job platform for experienced professionals, aimed first at people aged 40 and over in Africa and the Middle East. It never shows a job that carries an upper age limit or an age range.

> Working name. See [docs/BUSINESS.md](docs/BUSINESS.md#1-name) for the name check and the clearance still needed.

## What works today (MVP)

| Area | Features |
|---|---|
| Job seekers | Free account, profile (experience, skills, languages, preferred work types, remote), search by keyword, country, work type and remote, save jobs, one-click apply with a note, track application status |
| Employers | Free account, must sign the **Age-Inclusive Pledge** before posting, post jobs (blocked automatically if they contain age limits or age-biased wording), view applicants, move them through stages, close jobs, "Age-Inclusive Employer" badge |
| Age filter | Detects age caps, age ranges and coded wording ("young and dynamic") in **English, French and Arabic**, including Arabic-Indic digits. Minimum legal working age ("18+") is allowed. See `src/ageFilter.js` |
| Job feeds | Importer for free feeds (Remotive, Jobicy, optional Adzuna for South Africa) that drops age-restricted listings. Imported jobs link to the original source |
| Moderation | Anyone can report a listing. Admins see reports, remove jobs, feature jobs for 30 days, verify companies, and view the import log |
| Email | Password reset, new-applicant emails to employers, status-change emails to seekers, daily job-alert digests with one-click unsubscribe. Providers: Resend or Brevo, or console logging in development (`src/mailer.js`) |
| Job alerts | Seekers save any search as an alert (up to 10) and get new matches by email (`npm run alerts`) |
| Talent search | Verified employers can search seekers who opted in, by skills, country and minimum years of experience |
| Payments | Paystack checkout for "feature this job for 30 days". Signature-checked webhook, amount and currency verification, and a payment can never be applied twice (`src/payments.js`) |
| Privacy rights | Seekers and employers can download all their data (JSON) and permanently delete their account |
| Employer insight | Job view counts on the employer dashboard (no third-party tracking) |
| Languages | English, Arabic (full right-to-left layout), French |
| Accessibility for 40+ | 18px base text, three text sizes, high-contrast mode, 48px touch targets, keyboard focus outlines, skip link, works without JavaScript |
| SEO | schema.org `JobPosting` data on direct jobs (eligible for Google's job search features), `sitemap.xml`, `robots.txt` |
| Security | scrypt password hashing, HttpOnly SameSite session cookies, CSRF tokens on every form, strict Content-Security-Policy, rate limits on login, registration and reports, auto-escaped HTML templates, open-redirect protection |
| Low bandwidth | Server-rendered pages, one small CSS file and about 2 KB of JavaScript. No framework or tracking scripts |

## Egypt mode and hands-off publishing (default)
- `MARKET=EG` (default): Egypt only, Arabic first, Egyptian cities and governorates recognised, jobs located abroad skipped (remote jobs open to anyone are kept).
- **Newspaper, PDF, photo or pasted ads**: sign in as admin, open `/admin/ads`, paste text or upload a PDF/photo. Each ad is read (free offline OCR in Arabic, English and French), split, checked for age limits and scam signs (fees, Vodafone Cash payments, etc.) and published at once. Only the job facts and the source name are published; scans are not stored.
- **Daily robot**: the app runs the importers itself every `AUTO_INGEST_HOURS` (default 6): aggregators in `INGEST_SOURCES`, connected employer job boards, and the `WATCH_URLS` list (dated e-paper links supported).
- **No moderator needed**: ads reported by `REPORT_HIDE_THRESHOLD` different people (default 3) are hidden automatically; restore at `/admin`.
- Legal checklist for Egypt: [docs/EGYPT-LEGAL.md](docs/EGYPT-LEGAL.md).

## Run it locally

Requires Node.js 22.13 or newer. The database is SQLite, built into Node, so nothing else needs installing.

```bash
npm install
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='choose-a-long-password' npm run seed -- --demo
npm start                # http://localhost:3000
npm test                 # 43 automated tests
npm run alerts           # send job-alert emails (printed to console in development)
npm run backup           # back up the database
npm run ingest           # pull jobs from the free feeds (needs internet)
```

Demo logins (local only): `employer1@demo.local` or `seeker@demo.local`, password `demo-password-123`. All demo companies are labelled "(fictional)".

## Deploy

**Quick public preview:** one-click Render Blueprint (`render.yaml`), running in demo mode with fictional data. See the top of [deploy/DEPLOY.md](deploy/DEPLOY.md).

**Full guide: [deploy/DEPLOY.md](deploy/DEPLOY.md)**. It covers one server with automatic HTTPS, scheduled feeds, alerts and backups, plus email and payment setup and a launch checklist.

Minimal container run:

1. Copy `.env.example` to `.env` and set `SESSION_SECRET` (`openssl rand -hex 32`), `BASE_URL` and `NODE_ENV=production`.
2. Build and run the container on any host with a persistent disk:
   ```bash
   docker build -t lessashaghal .
   docker run -d -p 3000:3000 --env-file .env -v lessashaghal-data:/app/data lessashaghal
   docker exec <container> npm run seed     # creates the admin account
   ```
3. Put it behind HTTPS (most hosts provide this).
4. Schedule `npm run ingest` once or twice a day (cron, or your host's scheduler).
5. Back up `data/app.db` every day.

**Hosting cost:** the app is small enough for the cheapest tiers. Free tiers that keep a persistent disk are rare and change often, so check current pricing. I have not verified any provider's current free tier. A small VPS typically costs a few US dollars a month (requires manual verification).

## Project layout

```
src/
  server.js        entry point
  app.js           routes, security middleware, queries
  views.js         all pages (auto-escaping templates)
  ageFilter.js     age-restriction detector (EN/FR/AR)
  i18n.js          UI strings and country list
  auth.js          passwords, sessions, CSRF, rate limiting
  routes-extra.js  password reset, account, alerts, talent search, payments
  mailer.js        email templates (EN/AR/FR) and providers
  payments.js      Paystack checkout, verification, webhook
  alerts.js        job-alert digest
  search.js        shared job search query
  db.js            SQLite schema
  pages.js         About / Privacy (DRAFT) / Terms (DRAFT)
  ingest/          free job-feed connectors and importer
public/            CSS, ~2 KB JS, icon, PWA manifest
scripts/seed.js    admin account and optional demo data
test/              node:test suites
deploy/            docker-compose (app + HTTPS + scheduler), Caddyfile, DEPLOY.md
docs/BUSINESS.md   name, monetization, legal checklist, roadmap
docs/brand/        logo files and brand guide
docs/pitch/        investor deck
```

## Known limits

- **Age filter is a heuristic.** It catches the common phrasings in the test suite but will miss creative wording. User reports and admin review are the backstop.
- **The feed connectors could not be tested live.** The build sandbox blocks those hosts. Field names follow each provider's documentation, and the importer itself is tested with sample data. Run `npm run ingest` once after deploying and check the admin import log.
- **Free feeds are mostly remote and global roles.** There is no free, legal, comprehensive feed of on-site jobs in Africa and the Middle East. Regional volume has to come from employers posting directly, plus partnerships. Do not scrape LinkedIn, Indeed, Bayt and similar sites; their terms forbid it.
- **Arabic and French text** was written by an AI and needs review by native speakers.
- **Privacy Policy and Terms are drafts.** A lawyer must review them before launch.
- **Not built yet:** CV upload, WhatsApp alerts, subscription plans, automatic employer verification against business registries. See the roadmap.
- **Live email and payment delivery are untested** because they need your accounts. Both are tested with simulated providers and signed webhooks.
- **SQLite** comfortably handles a single server at early-stage traffic. Moving to PostgreSQL is a later step if needed.
