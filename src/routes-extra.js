'use strict';
const crypto = require('node:crypto');
const express = require('express');
const config = require('./config');
const auth = require('./auth');
const views = require('./views');
const { html } = require('./html');
const vx = require('./views-extra');
const payments = require('./payments');
const { sendMail } = require('./mailer');
const { cleanQuery } = require('./search');
const { COUNTRIES } = require('./i18n');
const { cleanBoard } = require('./ingest/employers');

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

function registerExtraRoutes(app, db, { send, requireRole, str, int, companyFor }) {
  // ---------- password reset ----------
  app.get('/forgot', (req, res) => send(res, vx.forgot(req.ctx, {})));

  app.post('/forgot', async (req, res) => {
    if (auth.rateLimited(`forgot:${req.ip}`, 5)) return send(res, vx.forgot(req.ctx, { error: req.ctx.t('too_many') }), 429);
    const email = str(req.body.email, 200).toLowerCase();
    const user = db.prepare('SELECT id, email, lang FROM users WHERE email = ?').get(email);
    if (user) {
      const token = crypto.randomBytes(32).toString('base64url');
      db.prepare('DELETE FROM password_resets WHERE user_id = ?').run(user.id);
      db.prepare('INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
        .run(sha256(token), user.id, new Date(Date.now() + 3600e3).toISOString());
      await sendMail('reset', { to: user.email, lang: user.lang, vars: { link: `${config.baseUrl}/reset?token=${token}` } });
    }
    // Same answer whether or not the account exists, so emails cannot be enumerated.
    send(res, vx.forgot(req.ctx, { sent: true }));
  });

  const validReset = (token) => token && db.prepare('SELECT * FROM password_resets WHERE token_hash = ? AND used = 0 AND expires_at > ?')
    .get(sha256(String(token)), new Date().toISOString());

  app.get('/reset', (req, res) => {
    const ok = validReset(req.query.token);
    send(res, vx.reset(req.ctx, { token: ok ? req.query.token : '', invalid: !ok }), ok ? 200 : 400);
  });

  app.post('/reset', (req, res) => {
    const row = validReset(req.body.token);
    if (!row) return send(res, vx.reset(req.ctx, { invalid: true }), 400);
    const password = String(req.body.password || '');
    if (password.length < 10 || password.length > 200) return send(res, vx.reset(req.ctx, { token: req.body.token, error: req.ctx.t('password_hint') }), 400);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(auth.hashPassword(password), row.user_id);
    db.prepare('UPDATE password_resets SET used = 1 WHERE token_hash = ?').run(row.token_hash);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(row.user_id); // sign out everywhere
    res.redirect('/login?ok=reset');
  });

  // ---------- account: language, export, delete ----------
  const accountUser = (id) => db.prepare('SELECT id, email, name, role, lang, created_at FROM users WHERE id = ?').get(id);

  app.get('/account', requireRole('seeker', 'employer', 'admin'), (req, res) => {
    const alerts = db.prepare('SELECT * FROM job_alerts WHERE user_id = ? ORDER BY id DESC').all(req.user.id);
    send(res, vx.account(req.ctx, { user: accountUser(req.user.id), alerts }));
  });

  app.post('/account/lang', requireRole('seeker', 'employer', 'admin'), (req, res) => {
    const lang = config.languages.includes(req.body.lang) ? req.body.lang : 'en';
    db.prepare('UPDATE users SET lang = ? WHERE id = ?').run(lang, req.user.id);
    res.redirect('/account?ok=saved');
  });

  app.get('/account/export', requireRole('seeker', 'employer', 'admin'), (req, res) => {
    const id = req.user.id;
    const data = {
      exported_at: new Date().toISOString(),
      account: accountUser(id),
      profile: db.prepare('SELECT * FROM seeker_profiles WHERE user_id = ?').get(id) || null,
      company: db.prepare('SELECT * FROM companies WHERE owner_id = ?').get(id) || null,
      applications: db.prepare('SELECT a.*, j.title FROM applications a JOIN jobs j ON j.id = a.job_id WHERE a.seeker_id = ?').all(id),
      saved_jobs: db.prepare('SELECT * FROM saved_jobs WHERE user_id = ?').all(id),
      job_alerts: db.prepare('SELECT query_json, created_at FROM job_alerts WHERE user_id = ?').all(id),
      jobs_posted: db.prepare('SELECT j.* FROM jobs j JOIN companies c ON c.id = j.company_id WHERE c.owner_id = ?').all(id),
      payments: db.prepare('SELECT p.* FROM payments p JOIN companies c ON c.id = p.company_id WHERE c.owner_id = ?').all(id),
    };
    res.set('Content-Disposition', `attachment; filename="${config.brand.name.toLowerCase()}-my-data.json"`);
    res.type('application/json').send(JSON.stringify(data, null, 2));
  });

  app.post('/account/delete', requireRole('seeker', 'employer'), (req, res) => {
    const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
    if (!auth.verifyPassword(String(req.body.password || ''), row.password_hash)) {
      const alerts = db.prepare('SELECT * FROM job_alerts WHERE user_id = ?').all(req.user.id);
      return send(res, vx.account(req.ctx, { user: accountUser(req.user.id), alerts, error: req.ctx.t('bad_login') }), 401);
    }
    // ON DELETE CASCADE removes profile, company, its jobs, applications, alerts, sessions.
    db.prepare('DELETE FROM users WHERE id = ?').run(req.user.id);
    res.append('Set-Cookie', `sid=; Max-Age=0; ${res.locals.cookieOpts}`);
    res.redirect('/?ok=deleted');
  });

  // ---------- job alerts ----------
  app.post('/alerts', requireRole('seeker'), (req, res) => {
    const q = cleanQuery(req.body);
    const count = db.prepare('SELECT COUNT(*) n FROM job_alerts WHERE user_id = ?').get(req.user.id).n;
    if (count < 10) {
      db.prepare('INSERT OR IGNORE INTO job_alerts (user_id, query_json, unsubscribe_token) VALUES (?, ?, ?)')
        .run(req.user.id, JSON.stringify(q), crypto.randomBytes(24).toString('base64url'));
    }
    res.redirect(`/jobs?${new URLSearchParams({ ...q, ok: 'alert' }).toString()}`);
  });

  app.post('/alerts/:id/delete', requireRole('seeker'), (req, res) => {
    db.prepare('DELETE FROM job_alerts WHERE id = ? AND user_id = ?').run(int(req.params.id), req.user.id);
    res.redirect('/account');
  });

  // One-click unsubscribe from the email link, no sign-in needed.
  app.get('/alerts/unsubscribe', (req, res) => {
    db.prepare('DELETE FROM job_alerts WHERE unsubscribe_token = ?').run(String(req.query.token || ''));
    send(res, views.staticPage(req.ctx, { title: req.ctx.t('alerts_t'), body: html`<p>${req.ctx.t('unsubscribed')}</p>` }));
  });

  // ---------- talent search for verified employers ----------
  app.get('/employer/talent', requireRole('employer'), (req, res) => {
    const company = companyFor(req.user.id);
    const q = {
      q: str(req.query.q, 100),
      country: COUNTRIES.includes(req.query.country) || req.query.country === 'WW' ? req.query.country : '',
      min: int(req.query.min, 0, 60) || '',
    };
    let people = [];
    if (company.verified) {
      const where = ['p.visible_to_employers = 1', "u.role = 'seeker'"];
      const params = [];
      for (const term of q.q.split(/[\s,]+/).filter(Boolean).slice(0, 6)) {
        where.push("(p.skills LIKE ? ESCAPE '\\' OR p.headline LIKE ? ESCAPE '\\' OR p.summary LIKE ? ESCAPE '\\')");
        const like = `%${term.replace(/[\\%_]/g, (m) => '\\' + m)}%`;
        params.push(like, like, like);
      }
      if (q.country) { where.push('p.country = ?'); params.push(q.country); }
      if (q.min) { where.push('p.years_experience >= ?'); params.push(q.min); }
      people = db.prepare(`SELECT u.name, u.email, p.headline, p.country, p.city, p.years_experience, p.skills, p.work_types
        FROM seeker_profiles p JOIN users u ON u.id = p.user_id WHERE ${where.join(' AND ')}
        ORDER BY p.years_experience DESC LIMIT 50`).all(...params);
    }
    send(res, vx.talent(req.ctx, { verified: Boolean(company.verified), q, people }));
  });

  // ---------- featured job payments ----------
  const ownJob = (req) => {
    const company = companyFor(req.user.id);
    const job = db.prepare("SELECT * FROM jobs WHERE id = ? AND company_id = ? AND status = 'open'").get(int(req.params.id), company.id);
    return { company, job };
  };
  const priceLabel = () => {
    const s = payments.settings();
    if (!s.enabled) return '';
    return new Intl.NumberFormat('en', { style: 'currency', currency: s.currency }).format(s.price / 100);
  };

  app.get('/employer/jobs/:id/feature', requireRole('employer'), (req, res, next) => {
    const { job } = ownJob(req);
    if (!job) return next();
    send(res, vx.feature(req.ctx, { job, enabled: payments.settings().enabled, priceLabel: priceLabel() }));
  });

  app.post('/employer/jobs/:id/feature', requireRole('employer'), async (req, res, next) => {
    const { company, job } = ownJob(req);
    if (!job) return next();
    try {
      const url = await payments.startFeaturePayment(db, { company, job, email: req.user.email, callbackUrl: `${config.baseUrl}/payments/callback` });
      res.redirect(303, url);
    } catch (e) {
      console.error(`[payments] ${e.message}`);
      send(res, vx.feature(req.ctx, { job, enabled: payments.settings().enabled, priceLabel: priceLabel(), error: req.ctx.t('error') }), 502);
    }
  });

  // Paystack sends the buyer back here with ?reference=...
  app.get('/payments/callback', requireRole('employer'), async (req, res) => {
    const reference = String(req.query.reference || '');
    const p = db.prepare('SELECT p.* FROM payments p JOIN companies c ON c.id = p.company_id WHERE p.reference = ? AND c.owner_id = ?').get(reference, req.user.id);
    let ok = false;
    if (p) {
      try { ok = (await payments.verifyAndFulfil(db, reference)).ok; } catch (e) { console.error(`[payments] verify ${reference}: ${e.message}`); }
    }
    res.redirect(ok ? '/dashboard?ok=paid' : '/dashboard?ok=payfail');
  });

  // Server-to-server notification from Paystack. Signature-checked; CSRF does not apply.
  app.post('/webhooks/paystack', express.raw({ type: 'application/json', limit: '100kb' }), (req, res) => {
    const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
    if (!payments.webhookSignatureValid(raw, req.get('x-paystack-signature'))) return res.sendStatus(401);
    let event;
    try { event = JSON.parse(raw.toString('utf8')); } catch { return res.sendStatus(400); }
    if (event.event === 'charge.success' && event.data?.reference) {
      const r = payments.fulfil(db, event.data.reference, { amount: event.data.amount, currency: event.data.currency });
      if (!r.ok) console.error(`[payments] webhook ${event.data.reference}: ${r.reason}`);
    }
    res.sendStatus(200);
  });

  // ---------- employer: connect an existing job board / feed ----------
  app.post('/employer/ats', requireRole('employer'), (req, res) => {
    const company = companyFor(req.user.id);
    const provider = ['greenhouse', 'lever', 'ashby', 'feed'].includes(req.body.ats_provider) ? req.body.ats_provider : '';
    const board = provider ? cleanBoard(provider, req.body.ats_board) : '';
    if (provider && !board) return res.redirect('/dashboard?ok=atsbad');
    db.prepare('UPDATE companies SET ats_provider = ?, ats_board = ? WHERE id = ?').run(provider, board || '', company.id);
    res.redirect('/dashboard?ok=saved');
  });

  // ---------- admin: verify companies ----------
  app.post('/admin/companies/:id/verify', requireRole('admin'), (req, res) => {
    db.prepare('UPDATE companies SET verified = 1 WHERE id = ?').run(int(req.params.id));
    res.redirect('/admin');
  });
}

module.exports = { registerExtraRoutes };
