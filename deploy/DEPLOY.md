# Deploying Lessa Shaghal

## Free launch on Render (about 20 minutes, no money, no server)

This publishes Lessa Shaghal as a **public job-ads board**: anyone can browse and apply by phone, email
or link; there are no visitor accounts; only you sign in, to publish ads.

**You need:** a GitHub account (the code is already in `expoterp/expoterp`) and an email address.

1. Go to **render.com** and sign up with **GitHub**. When GitHub asks, allow Render to see the `expoterp` repository.
2. In Render click **New +** → **Blueprint**. Choose the `expoterp/expoterp` repository. Render reads `render.yaml`.
3. Render asks for a few values. Fill in:
   - `ADMIN_EMAIL`: the email you will log in with.
   - `ADMIN_PASSWORD`: a password of at least 10 characters. Keep it private.
   - `SUPPORT_EMAIL`: the public email advertisers will write to.
   - `OPERATOR_NAME`, `OPERATOR_ADDRESS`: your legal name and address in Egypt (shown on the Privacy and Terms pages).
   - `INGEST_SOURCES`, `JOOBLE_API_KEY`, `WATCH_URLS`: leave empty for now if you have nothing yet.
4. Click **Apply**. The first build takes several minutes. Your site will be at an address like `https://lessashaghal.onrender.com` (shown at the top of the service page).
5. Open `https://<your-address>/login`, sign in, then click **نشر إعلانات** to publish your first ads.

**Keep it awake (free):** free Render services sleep after about 15 minutes without visits, and the robot
cannot import while asleep. Create a free monitor at **uptimerobot.com** that opens
`https://<your-address>/healthz` every 5 minutes. Render's free plan includes enough hours a month for
one service to run all the time (per their docs; verify).

**What the free plan cannot do:**
- **No permanent storage.** The database is empty after every restart or redeploy. Jobs from feeds and
  `WATCH_URLS` come back automatically within minutes; **ads you pasted by hand do not**. Keep your
  pasted text (for example in a Google Doc) so you can paste it again, or move to a host with a disk.
- **Slower OCR.** Tested in a container limited to 512 MB and 0.1 CPU: one scanned page took about
  23 seconds and the app used about 240 MB. Render's real CPU share may differ, and big multi-page PDFs
  take longer. Pasting text is instant.
- Render's free-plan terms change; check their pricing page.

**Getting jobs in automatically:** request a free API key at Jooble's partner page, then in Render →
your service → **Environment** set `INGEST_SOURCES=jooble` and `JOOBLE_API_KEY=<your key>`. Add newspaper
links you are allowed to use to `WATCH_URLS` (format in `.env.example`).

**Before you promote it widely:** read `docs/EGYPT-LEGAL.md`. Running with no visitor accounts keeps
personal data to a minimum, but the licensing questions (Ministry of Labour, media regulator, data
protection for logs and for ads' contact details) still need a lawyer's answer.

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
