# Deploying Lessa Shaghal

## Fastest: free public preview on Render (about 15 minutes, no domain, no server)

For showing the product to investors, partners and testers. **Not for real users:** on the free plan the database is wiped whenever the service restarts or redeploys, so the app runs in demo mode with fictional data. A banner on every page warns visitors, and search engines are told not to index it.

1. Sign up at render.com with your GitHub account, and allow Render to access the `expoterp/expoterp` repository.
2. In Render, choose **New → Blueprint**, pick the repository and the branch that contains `render.yaml`, then click **Apply**.
3. Wait for the build (several minutes). Your site is at `https://lessashaghal.onrender.com`, or a similar name if that one is taken.
4. The admin password is in Render → your service → **Environment** (`ADMIN_PASSWORD`). Log in as `admin@lessashaghal.demo`.

Demo logins for visitors: `seeker@demo.local` and `employer1@demo.local`, password `demo-password-123`.

Free instances sleep when idle, so the first visit after a quiet period takes some seconds to load. Render's free-tier terms change, so check their pricing page.

**To move to real users on Render:** switch the instance to a paid plan, uncomment the `disk` block in `render.yaml`, set `DEMO_MODE` to `0`, and set `BASE_URL` to your own domain once you have one. Everything else in this guide (email, payments, legal) still applies.

## Full setup: your own server

One small Linux server runs everything: the app, automatic HTTPS (Caddy with free Let's Encrypt certificates), and a scheduler that imports job feeds, sends job alerts and backs up the database every 12 hours.

**What was tested before release:** the app container starts, serves pages, passes its health check, runs as a non-root user and writes backups. The compose file and Caddy configuration pass validation. **Not tested:** a real domain with a real HTTPS certificate, live email delivery and live Paystack payments. Those need your accounts, so test them in the order below.

## 1. What you need

| Item | Notes |
|---|---|
| Domain name | For example lessashaghal.com. Check availability. Typically about 10–20 USD a year (verify) |
| Linux server (VPS) | 1 vCPU, 1–2 GB RAM, 20+ GB disk, Ubuntu 24.04. Providers include Hetzner, DigitalOcean, Vultr and Linode. Small servers usually cost a few USD a month (verify current prices) |
| Email service | Resend or Brevo. Both have offered free tiers with daily limits (verify) |
| Paystack account | Free to open; fees are charged per transaction (verify). Needs a registered business to go live |

**Where to host:** some of your target countries restrict sending personal data abroad, for example Nigeria (NDPA 2023) and Saudi Arabia (PDPL) (verify the details with counsel). Ask your lawyer before choosing a data-centre region. A European region is a common starting choice because of the GDPR adequacy framework, but that is not legal advice.

## 2. Server setup (about 30 minutes)

```bash
# On the new server, as root
apt update && apt -y upgrade
curl -fsSL https://get.docker.com | sh          # official Docker install script
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable

git clone <your-repo-url> lessashaghal && cd lessashaghal
cp .env.example .env
nano .env
```

In `.env`, set at least:

```
NODE_ENV=production
BASE_URL=https://lessashaghal.com
DOMAIN=lessashaghal.com
SESSION_SECRET=<output of: openssl rand -hex 32>
DB_PATH=/app/data/app.db
SUPPORT_EMAIL=support@lessashaghal.com
```

## 3. Point the domain at the server

At your domain registrar, create:
- an `A` record for `lessashaghal.com`, pointing to your server's IP address
- an `A` record for `www.lessashaghal.com`, pointing to the same IP

Wait until `ping lessashaghal.com` shows your server's IP. This can take minutes or hours.

## 4. Start

```bash
docker compose -f deploy/docker-compose.yml up -d --build
docker compose -f deploy/docker-compose.yml exec app sh -c \
  "ADMIN_EMAIL=you@lessashaghal.com ADMIN_PASSWORD='a-very-long-password' npm run seed"
```

Open https://lessashaghal.com. Caddy fetches the certificate on the first visit.

## 5. Email (password reset, alerts, notifications)

1. Create a Resend or Brevo account and add your domain.
2. Add the DNS records they give you (SPF, DKIM, often DMARC). Without them, emails land in spam.
3. In `.env` set `MAIL_PROVIDER=resend` (or `brevo`), the matching API key, and `MAIL_FROM=Lessa Shaghal <no-reply@lessashaghal.com>`.
4. Restart: `docker compose -f deploy/docker-compose.yml up -d`.
5. Test: use "Forgot your password?" with your own account.

Until this is set up, `MAIL_PROVIDER=log` prints emails to the app log (`docker compose logs app`), and nothing is delivered.

## 6. Payments (featured jobs)

1. Open a Paystack account and complete business verification.
2. In `.env` set `PAYSTACK_SECRET_KEY=sk_test_...`, `PAYMENT_CURRENCY` (for example NGN, GHS, ZAR or KES, whichever your account supports) and `FEATURE_PRICE` in the smallest unit (`1500000` = 15,000.00 NGN).
3. In the Paystack dashboard, set the **webhook URL** to `https://lessashaghal.com/webhooks/paystack`.
4. Restart. Then, as an employer, open a job on your dashboard, choose "Feature this job", and pay with Paystack's test card.
5. Confirm the job shows a gold border. Then switch to the `sk_live_` key.

Without these settings, the "Feature" page asks employers to contact you instead. Nothing breaks.

## 7. Job feeds

The scheduler runs `npm run ingest` every 12 hours. Check **Admin → Recent feed imports** after the first run. If a feed shows an error, its API may have changed; the connectors are in `src/ingest/sources.js`. Read each provider's terms first. For South African jobs, add a free Adzuna developer key (`ADZUNA_APP_ID`, `ADZUNA_APP_KEY`).

## 8. Backups: copy them off the server

The scheduler keeps the 14 newest backups inside the data volume. Also copy them off the server regularly, because a backup that lives only on the same disk is lost with it:

```bash
# On your own computer, for example weekly. Find the exact volume path with: docker volume ls
scp root@<server-ip>:/var/lib/docker/volumes/deploy_data/_data/backups/*.db ./lessashaghal-backups/
```

To **restore**: stop the app, copy a backup file over `app.db` in the data volume, and start the app again. Practise this once before you have real users.

## 9. Updating

```bash
cd lessashaghal && git pull
docker compose -f deploy/docker-compose.yml up -d --build
```

Database changes are applied automatically at startup (`migrate()` in `src/db.js`).

## 10. Monitoring

- Use a free uptime monitor pointed at `https://lessashaghal.com/healthz`. Several services offer one; check their terms.
- To see logs: `docker compose -f deploy/docker-compose.yml logs -f app scheduler`.

## Launch checklist

- [ ] Lawyer reviewed Privacy Policy and Terms (`src/pages.js`)
- [ ] Native speakers reviewed Arabic and French (`src/i18n.js`, `src/i18n-extra.js`, `src/mailer.js`)
- [ ] `SUPPORT_EMAIL` is a real, monitored inbox
- [ ] Password reset email arrives and is not in spam
- [ ] Paystack test payment features a job; then switched to the live key
- [ ] First feed import ran without errors
- [ ] Off-server backup copied, and a restore practised once
- [ ] Demo data **not** loaded in production (the seed script refuses when `NODE_ENV=production`)
