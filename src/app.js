'use strict';
const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');
const config = require('./config');
const auth = require('./auth');
const views = require('./views');
const pages = require('./pages');
const { tx } = require('./db');
const { translator, COUNTRIES, WORK_TYPES } = require('./i18n');
const { detectAgeRestriction } = require('./ageFilter');
const { cleanQuery, jobWhere } = require('./search');
const { sendMail } = require('./mailer');
const { registerExtraRoutes } = require('./routes-extra');

const FLASH = {
  applied: ['ok', 'apply_sent'], saved: ['ok', 'saved_ok'], reported: ['ok', 'report_thanks'], posted: ['ok', 'saved_ok'],
  alert: ['ok', 'alert_created'], reset: ['ok', 'reset_done'], deleted: ['ok', 'deleted'], paid: ['ok', 'pay_ok'], payfail: ['error', 'pay_fail'], atsbad: ['error', 'ats_bad'],
};
const APP_STATUSES = ['submitted', 'viewed', 'shortlisted', 'interview', 'offer', 'rejected', 'hired'];

function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

const int = (v, min = 0, max = 1e9) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : null;
};
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const safeNext = (n) => (typeof n === 'string' && /^\/[^/\\]/.test(n) ? n : '/dashboard');

function createApp(db) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers. CSP forbids inline scripts (only our static JS files run).
  app.use((req, res, next) => {
    res.set({
      // JSON-LD blocks are data, not executed script, so they are not affected by script-src.
      'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    });
    if (config.isProd) res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    next();
  });

  app.use(express.static(path.join(__dirname, '..', 'public'), { maxAge: config.isProd ? '7d' : 0 }));
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));

  // Session, language and CSRF context.
  app.use((req, res, next) => {
    const cookies = parseCookies(req.headers.cookie);
    const cookieOpts = `Path=/; HttpOnly; SameSite=Lax${config.isProd ? '; Secure' : ''}`;
    req.sessionToken = cookies.sid || null;
    req.user = auth.userForToken(db, req.sessionToken);
    let anon = cookies.aid;
    if (!anon) {
      anon = crypto.randomBytes(18).toString('base64url');
      res.append('Set-Cookie', `aid=${anon}; Max-Age=31536000; ${cookieOpts}`);
    }
    req.csrfKey = req.user ? req.sessionToken : anon;

    let lang = cookies.lang;
    if (!config.languages.includes(lang)) {
      const accept = String(req.headers['accept-language'] || '').toLowerCase();
      lang = config.languages.find((l) => accept.startsWith(l)) || config.defaultLang;
    }
    const flashKey = FLASH[req.query.ok];
    const t = translator(lang);
    req.ctx = {
      t, lang, user: req.user, path: req.originalUrl, csrf: auth.csrfFor(req.csrfKey),
      flash: flashKey ? { type: flashKey[0], msg: t(flashKey[1]) } : null,
    };
    res.locals.cookieOpts = cookieOpts;
    next();
  });

  // CSRF check on every POST.
  app.use((req, res, next) => {
    if (req.method !== 'POST' || req.path.startsWith('/webhooks/')) return next();
    if (!auth.csrfValid(req.csrfKey, req.body?._csrf ?? (req.is('multipart/form-data') ? req.query._csrf : undefined))) {
      return res.status(403).send(views.errorPage(req.ctx, { status: 403, message: req.ctx.t('error') }).toString());
    }
    next();
  });

  const send = (res, page, status = 200) => res.status(status).type('html').send(page.toString());
  const requireRole = (...roles) => (req, res, next) => {
    if (!req.user) return res.redirect(`/login?next=${encodeURIComponent(req.originalUrl)}`);
    if (!roles.includes(req.user.role)) return send(res, views.errorPage(req.ctx, { status: 403, message: req.ctx.t('forbidden') }), 403);
    next();
  };

  // ---------- queries ----------
  const JOB_SELECT = `
    SELECT j.*, c.name AS company_name, c.pledge_signed_at, c.website AS company_website,
      (j.featured_until IS NOT NULL AND j.featured_until > datetime('now')) AS is_featured
    FROM jobs j LEFT JOIN companies c ON c.id = j.company_id`;

  const stats = () => ({
    jobs: db.prepare("SELECT COUNT(*) n FROM jobs WHERE status='open'").get().n,
    employers: db.prepare('SELECT COUNT(*) n FROM companies WHERE pledge_signed_at IS NOT NULL').get().n,
    countries: db.prepare("SELECT COUNT(DISTINCT country) n FROM jobs WHERE status='open' AND country <> '' AND country <> 'WW'").get().n,
    seekers: db.prepare("SELECT COUNT(*) n FROM users WHERE role='seeker'").get().n,
    applications: db.prepare('SELECT COUNT(*) n FROM applications').get().n,
  });

  function searchJobs(q, page) {
    const { sql: sqlWhere, params } = jobWhere(q);
    const total = db.prepare(`SELECT COUNT(*) n FROM jobs j LEFT JOIN companies c ON c.id = j.company_id ${sqlWhere}`).get(...params).n;
    const jobs = db.prepare(`${JOB_SELECT} ${sqlWhere} ORDER BY is_featured DESC, (j.source = 'direct') DESC, j.created_at DESC LIMIT ? OFFSET ?`)
      .all(...params, config.pageSize, (page - 1) * config.pageSize);
    return { jobs, total, pages: Math.max(1, Math.ceil(total / config.pageSize)) };
  }

  const getJob = (id) => db.prepare(`${JOB_SELECT} WHERE j.id = ?`).get(id);
  const companyFor = (userId) => db.prepare('SELECT * FROM companies WHERE owner_id = ?').get(userId);

  // ---------- public pages ----------
  app.get('/', (req, res) => {
    const featured = db.prepare(`${JOB_SELECT} WHERE j.status='open' AND j.featured_until > datetime('now') ORDER BY j.created_at DESC LIMIT 6`).all();
    const latest = db.prepare(`${JOB_SELECT} WHERE j.status='open' ORDER BY (j.source='direct') DESC, j.created_at DESC LIMIT 6`).all();
    send(res, views.home(req.ctx, { stats: stats(), featured, latest }));
  });

  app.get('/jobs', (req, res) => {
    const q = cleanQuery(req.query);
    const page = int(req.query.page, 1, 1000) || 1;
    const r = searchJobs(q, page);
    send(res, views.jobList(req.ctx, { ...r, page, q }));
  });

  app.get('/jobs/:id', (req, res, next) => {
    const job = getJob(int(req.params.id));
    if (!job || job.status === 'removed') return next();
    if (!/bot|crawl|spider|slurp/i.test(req.get('user-agent') || '')) db.prepare('UPDATE jobs SET view_count = view_count + 1 WHERE id = ?').run(job.id);
    const uid = req.user?.id;
    const applied = uid && db.prepare('SELECT 1 FROM applications WHERE job_id=? AND seeker_id=?').get(job.id, uid);
    const saved = uid && db.prepare('SELECT 1 FROM saved_jobs WHERE job_id=? AND user_id=?').get(job.id, uid);
    send(res, views.jobDetail(req.ctx, { job, applied: !!applied, saved: !!saved }));
  });

  app.post('/jobs/:id/apply', requireRole('seeker'), (req, res, next) => {
    const job = getJob(int(req.params.id));
    if (!job || job.status !== 'open' || job.source !== 'direct') return next();
    const r = db.prepare('INSERT OR IGNORE INTO applications (job_id, seeker_id, cover_note) VALUES (?, ?, ?)').run(job.id, req.user.id, str(req.body.cover_note, 3000));
    if (r.changes) {
      const owner = db.prepare('SELECT u.email, u.lang FROM companies c JOIN users u ON u.id = c.owner_id WHERE c.id = ?').get(job.company_id);
      if (owner) sendMail('new_application', { to: owner.email, lang: owner.lang, vars: { name: req.user.name, job: job.title, link: `${config.baseUrl}/employer/jobs/${job.id}/applicants` } });
    }
    res.redirect(`/jobs/${job.id}?ok=applied`);
  });

  app.post('/jobs/:id/save', requireRole('seeker'), (req, res, next) => {
    const job = getJob(int(req.params.id));
    if (!job) return next();
    const exists = db.prepare('SELECT 1 FROM saved_jobs WHERE user_id=? AND job_id=?').get(req.user.id, job.id);
    if (exists) db.prepare('DELETE FROM saved_jobs WHERE user_id=? AND job_id=?').run(req.user.id, job.id);
    else db.prepare('INSERT INTO saved_jobs (user_id, job_id) VALUES (?, ?)').run(req.user.id, job.id);
    res.redirect(`/jobs/${job.id}`);
  });

  app.post('/jobs/:id/report', (req, res, next) => {
    const job = getJob(int(req.params.id));
    if (!job) return next();
    if (auth.rateLimited(`report:${req.ip}`, 20)) return send(res, views.errorPage(req.ctx, { status: 429, message: req.ctx.t('too_many') }), 429);
    const reason = ['age', 'scam', 'other'].includes(req.body.reason) ? req.body.reason : 'other';
    const reporterKey = req.user ? `u${req.user.id}` : `ip:${require('node:crypto').createHash('sha256').update(`${config.sessionSecret}|${req.ip}`).digest('hex').slice(0, 16)}`;
    db.prepare('INSERT INTO reports (job_id, reporter_id, reason, details, reporter_key) VALUES (?, ?, ?, ?, ?)').run(job.id, req.user?.id ?? null, reason, str(req.body.details, 1000), reporterKey);
    // No moderator on duty: an ad reported by enough different people is hidden automatically.
    // The owner can restore it from /admin if the reports were wrong.
    const distinct = db.prepare("SELECT COUNT(DISTINCT reporter_key) n FROM reports WHERE job_id = ? AND resolved = 0 AND reporter_key <> ''").get(job.id).n;
    if (distinct >= config.reportHideThreshold && job.source !== 'direct' || distinct >= config.reportHideThreshold + 2) {
      db.prepare("UPDATE jobs SET status = 'removed' WHERE id = ? AND status = 'open'").run(job.id);
    }
    res.redirect(`/jobs/${job.id}?ok=reported`);
  });

  app.get('/lang/:code', (req, res) => {
    const lang = config.languages.includes(req.params.code) ? req.params.code : config.defaultLang;
    res.append('Set-Cookie', `lang=${lang}; Max-Age=31536000; Path=/; SameSite=Lax${config.isProd ? '; Secure' : ''}`);
    if (req.user) db.prepare('UPDATE users SET lang = ? WHERE id = ?').run(lang, req.user.id);
    const next = typeof req.query.next === 'string' && /^\/[^/\\]/.test(req.query.next) ? req.query.next : '/';
    res.redirect(next);
  });

  // Ads-board mode: public sign-up and employer pages are switched off.
  if (!config.signups) {
    app.use(['/register', '/employers'], (req, res) => res.redirect(302, '/'));
  }
  app.get('/employers', (req, res) => send(res, views.employersPage(req.ctx, { stats: stats() })));
  app.get('/pledge', (req, res) => send(res, views.pledgePage(req.ctx)));
  for (const name of ['about', 'privacy', 'terms']) {
    app.get(`/${name}`, (req, res) => send(res, views.staticPage(req.ctx, pages[name]())));
  }

  // ---------- auth ----------
  app.get('/register', (req, res) => {
    if (req.user) return res.redirect('/dashboard');
    send(res, views.register(req.ctx, { values: { role: req.query.role === 'employer' ? 'employer' : 'seeker' } }));
  });

  app.post('/register', (req, res) => {
    const { t } = req.ctx;
    const values = {
      role: req.body.role === 'employer' ? 'employer' : 'seeker',
      name: str(req.body.name, 100), email: str(req.body.email, 200).toLowerCase(), company: str(req.body.company, 120),
    };
    const password = String(req.body.password || '');
    const fail = (error) => send(res, views.register(req.ctx, { error, values }), 400);
    if (auth.rateLimited(`reg:${req.ip}`)) return fail(t('too_many'));
    if (!values.name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(values.email)) return fail(t('error'));
    if (password.length < 10 || password.length > 200) return fail(t('password_hint'));
    if (req.body.consent !== '1') return fail(t('consent'));
    if (values.role === 'employer' && !values.company) return fail(t('company_name'));
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(values.email)) return fail(t('email_taken'));

    const userId = tx(db, () => {
      const r = db.prepare('INSERT INTO users (email, password_hash, role, name, lang) VALUES (?, ?, ?, ?, ?)').run(values.email, auth.hashPassword(password), values.role, values.name, req.ctx.lang);
      const id = Number(r.lastInsertRowid);
      if (values.role === 'seeker') db.prepare('INSERT INTO seeker_profiles (user_id) VALUES (?)').run(id);
      else db.prepare('INSERT INTO companies (owner_id, name) VALUES (?, ?)').run(id, values.company);
      return id;
    });
    const token = auth.createSession(db, userId);
    res.append('Set-Cookie', `sid=${token}; Max-Age=${config.sessionDays * 86400}; ${res.locals.cookieOpts}`);
    res.redirect(values.role === 'seeker' ? '/profile' : '/employer/jobs/new');
  });

  app.get('/login', (req, res) => {
    if (req.user) return res.redirect('/dashboard');
    send(res, views.login(req.ctx, { next: safeNext(req.query.next) }));
  });

  app.post('/login', (req, res) => {
    const { t } = req.ctx;
    const email = str(req.body.email, 200).toLowerCase();
    const next = safeNext(req.body.next);
    if (auth.rateLimited(`login:${req.ip}`)) return send(res, views.login(req.ctx, { error: t('too_many'), next, email }), 429);
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user || !auth.verifyPassword(String(req.body.password || ''), user.password_hash)) {
      return send(res, views.login(req.ctx, { error: t('bad_login'), next, email }), 401);
    }
    const token = auth.createSession(db, user.id);
    res.append('Set-Cookie', `sid=${token}; Max-Age=${config.sessionDays * 86400}; ${res.locals.cookieOpts}`);
    res.redirect(next);
  });

  app.post('/logout', (req, res) => {
    auth.destroySession(db, req.sessionToken);
    res.append('Set-Cookie', `sid=; Max-Age=0; ${res.locals.cookieOpts}`);
    res.redirect('/');
  });

  // ---------- seeker ----------
  app.get('/profile', requireRole('seeker'), (req, res) => {
    const p = db.prepare('SELECT * FROM seeker_profiles WHERE user_id = ?').get(req.user.id);
    send(res, views.profile(req.ctx, { p }));
  });

  app.post('/profile', requireRole('seeker'), (req, res) => {
    const b = req.body;
    const types = [].concat(b.work_types || []).filter((w) => WORK_TYPES.includes(w)).join(',');
    const country = COUNTRIES.includes(b.country) || b.country === 'WW' ? b.country : '';
    db.prepare(`UPDATE seeker_profiles SET headline=?, country=?, city=?, years_experience=?, skills=?, languages=?, work_types=?,
      open_to_remote=?, summary=?, phone=?, visible_to_employers=? WHERE user_id=?`).run(
      str(b.headline, 140), country, str(b.city, 80), int(b.years_experience, 0, 70) ?? 0, str(b.skills, 500), str(b.languages, 200),
      types, b.open_to_remote === '1' ? 1 : 0, str(b.summary, 4000), str(b.phone, 40), b.visible_to_employers === '1' ? 1 : 0, req.user.id);
    res.redirect('/profile?ok=saved');
  });

  app.get('/dashboard', requireRole('seeker', 'employer', 'admin'), (req, res) => {
    if (req.user.role === 'admin') return res.redirect('/admin');
    if (req.user.role === 'seeker') {
      const apps = db.prepare(`SELECT a.*, j.title, COALESCE(c.name, j.external_company) company_name FROM applications a
        JOIN jobs j ON j.id = a.job_id LEFT JOIN companies c ON c.id = j.company_id WHERE a.seeker_id = ? ORDER BY a.created_at DESC`).all(req.user.id);
      const saved = db.prepare(`${JOB_SELECT} JOIN saved_jobs s ON s.job_id = j.id WHERE s.user_id = ? ORDER BY s.created_at DESC`).all(req.user.id);
      return send(res, views.seekerDashboard(req.ctx, { apps, saved }));
    }
    const company = companyFor(req.user.id);
    const jobs = db.prepare(`SELECT j.*, (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) applicant_count
      FROM jobs j WHERE j.company_id = ? AND j.status <> 'removed' ORDER BY j.created_at DESC`).all(company.id);
    send(res, views.employerDashboard(req.ctx, { company, jobs }));
  });

  // ---------- employer ----------
  app.post('/employer/pledge', requireRole('employer'), (req, res) => {
    if (req.body.agree === '1') db.prepare("UPDATE companies SET pledge_signed_at = datetime('now') WHERE owner_id = ? AND pledge_signed_at IS NULL").run(req.user.id);
    res.redirect('/employer/jobs/new');
  });

  app.get('/employer/jobs/new', requireRole('employer'), (req, res) => {
    const company = companyFor(req.user.id);
    send(res, views.newJob(req.ctx, { needsPledge: !company.pledge_signed_at }));
  });

  app.post('/employer/jobs', requireRole('employer'), (req, res) => {
    const { t } = req.ctx;
    const company = companyFor(req.user.id);
    if (!company.pledge_signed_at) return send(res, views.newJob(req.ctx, { needsPledge: true }), 400);
    const b = req.body;
    const values = {
      title: str(b.title, 140), description: str(b.description, 15000), city: str(b.city, 80),
      country: COUNTRIES.includes(b.country) || b.country === 'WW' ? b.country : '',
      work_type: WORK_TYPES.includes(b.work_type) ? b.work_type : 'full_time', remote: b.remote === '1' ? 1 : 0,
      min_experience: int(b.min_experience, 0, 50) ?? 0, salary_min: int(b.salary_min), salary_max: int(b.salary_max),
      salary_currency: str(b.salary_currency, 3).toUpperCase().replace(/[^A-Z]/g, ''),
    };
    if (!values.title || !values.description || !values.country) return send(res, views.newJob(req.ctx, { error: t('error'), values }), 400);
    const check = detectAgeRestriction(`${values.title}\n${values.description}`);
    if (check.restricted || check.biased) {
      return send(res, views.newJob(req.ctx, { error: t('age_blocked'), matches: check.matches, values }), 422);
    }
    const r = db.prepare(`INSERT INTO jobs (company_id, title, description, country, city, work_type, remote, min_experience, salary_min, salary_max, salary_currency, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', '+60 days'))`).run(
      company.id, values.title, values.description, values.country, values.city, values.work_type, values.remote,
      values.min_experience, values.salary_min, values.salary_max, values.salary_currency);
    res.redirect(`/jobs/${r.lastInsertRowid}?ok=posted`);
  });

  const ownJob = (req) => {
    const company = companyFor(req.user.id);
    return db.prepare('SELECT * FROM jobs WHERE id = ? AND company_id = ?').get(int(req.params.id), company.id);
  };

  app.get('/employer/jobs/:id/applicants', requireRole('employer'), (req, res, next) => {
    const job = ownJob(req);
    if (!job) return next();
    const apps = db.prepare(`SELECT a.*, u.name, u.email, p.headline, p.country, p.city, p.years_experience, p.skills, p.summary, p.phone
      FROM applications a JOIN users u ON u.id = a.seeker_id LEFT JOIN seeker_profiles p ON p.user_id = u.id
      WHERE a.job_id = ? ORDER BY a.created_at DESC`).all(job.id);
    db.prepare("UPDATE applications SET status='viewed', updated_at=datetime('now') WHERE job_id=? AND status='submitted'").run(job.id);
    send(res, views.applicants(req.ctx, { job, apps }));
  });

  app.post('/employer/applications/:id/status', requireRole('employer'), (req, res, next) => {
    const company = companyFor(req.user.id);
    const appRow = db.prepare('SELECT a.id, a.job_id, a.status FROM applications a JOIN jobs j ON j.id = a.job_id WHERE a.id = ? AND j.company_id = ?').get(int(req.params.id), company.id);
    if (!appRow || !APP_STATUSES.includes(req.body.status)) return next();
    const changed = db.prepare("UPDATE applications SET status=?, updated_at=datetime('now') WHERE id=? AND status <> ?").run(req.body.status, appRow.id, req.body.status);
    if (changed.changes && req.body.status !== 'viewed') {
      const info = db.prepare('SELECT u.email, u.lang, j.title FROM applications a JOIN users u ON u.id = a.seeker_id JOIN jobs j ON j.id = a.job_id WHERE a.id = ?').get(appRow.id);
      const tr = translator(info.lang);
      sendMail('status_change', { to: info.email, lang: info.lang, vars: { job: info.title, company: company.name, status: tr('st_' + req.body.status), link: `${config.baseUrl}/dashboard` } });
    }
    res.redirect(`/employer/jobs/${appRow.job_id}/applicants`);
  });

  app.post('/employer/jobs/:id/close', requireRole('employer'), (req, res, next) => {
    const job = ownJob(req);
    if (!job) return next();
    db.prepare("UPDATE jobs SET status='closed' WHERE id=?").run(job.id);
    res.redirect('/dashboard');
  });

  // ---------- admin ----------
  app.get('/admin', requireRole('admin'), (req, res) => {
    const reports = db.prepare('SELECT r.*, j.title FROM reports r JOIN jobs j ON j.id = r.job_id WHERE r.resolved = 0 ORDER BY r.created_at DESC LIMIT 200').all();
    const runs = db.prepare('SELECT * FROM ingest_log ORDER BY id DESC LIMIT 20').all();
    const pending = db.prepare(`SELECT c.*, u.email FROM companies c JOIN users u ON u.id = c.owner_id
      WHERE c.verified = 0 ORDER BY c.id DESC LIMIT 100`).all();
    const hidden = db.prepare("SELECT j.id, j.title, COUNT(r.id) n FROM jobs j JOIN reports r ON r.job_id = j.id WHERE j.status = 'removed' AND r.resolved = 0 GROUP BY j.id ORDER BY j.id DESC LIMIT 100").all();
    send(res, views.adminDashboard(req.ctx, { stats: stats(), reports, runs, pending, hidden }));
  });
  app.post('/admin/reports/:id/resolve', requireRole('admin'), (req, res) => {
    db.prepare('UPDATE reports SET resolved = 1 WHERE id = ?').run(int(req.params.id));
    res.redirect('/admin');
  });
  app.post('/admin/jobs/:id/restore', requireRole('admin'), (req, res) => {
    const id = int(req.params.id);
    db.prepare("UPDATE jobs SET status = 'open' WHERE id = ? AND status = 'removed'").run(id);
    db.prepare('UPDATE reports SET resolved = 1 WHERE job_id = ?').run(id);
    res.redirect('/admin');
  });

  app.post('/admin/jobs/:id/remove', requireRole('admin'), (req, res) => {
    const id = int(req.params.id);
    db.prepare("UPDATE jobs SET status='removed' WHERE id = ?").run(id);
    db.prepare('UPDATE reports SET resolved = 1 WHERE job_id = ?').run(id);
    res.redirect('/admin');
  });
  app.post('/admin/jobs/:id/feature', requireRole('admin'), (req, res) => {
    db.prepare("UPDATE jobs SET featured_until = datetime('now', '+30 days') WHERE id = ?").run(int(req.params.id));
    res.redirect(`/jobs/${int(req.params.id)}`);
  });

  registerExtraRoutes(app, db, { send, requireRole, str, int, companyFor, JOB_SELECT });
  require('./routes-ads').registerAdRoutes(app, db, { send, requireRole, str });

  // ---------- SEO & health ----------
  app.get('/robots.txt', (req, res) => res.type('text/plain').send(config.demoMode ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nDisallow: /employer/\nDisallow: /admin\nDisallow: /dashboard\nSitemap: ${config.baseUrl}/sitemap.xml\n`));
  app.get('/sitemap.xml', (req, res) => {
    const jobs = db.prepare("SELECT id, created_at FROM jobs WHERE status='open' AND source='direct' ORDER BY id DESC LIMIT 45000").all();
    const urls = ['/', '/jobs', '/employers', '/pledge', '/about'].map((p) => `<url><loc>${config.baseUrl}${p}</loc></url>`)
      .concat(jobs.map((j) => `<url><loc>${config.baseUrl}/jobs/${j.id}</loc><lastmod>${j.created_at.slice(0, 10)}</lastmod></url>`));
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
  });
  app.get('/healthz', (req, res) => res.json({ ok: true }));

  // ---------- errors ----------
  app.use((req, res) => send(res, views.errorPage(req.ctx, { status: 404, message: req.ctx.t('not_found') }), 404));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, _next) => {
    console.error(err);
    const ctx = req.ctx || { t: translator('en'), lang: 'en', path: '/', csrf: '' };
    send(res, views.errorPage(ctx, { status: 500, message: ctx.t('error') }), 500);
  });

  return app;
}

module.exports = { createApp };
