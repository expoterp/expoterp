'use strict';
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { outbox } = require('../src/mailer');
const { runDigest } = require('../src/alerts');
const payments = require('../src/payments');
const { hashPassword } = require('../src/auth');

function client(base) {
  const jar = {};
  async function req(method, path, form, headers = {}) {
    const res = await fetch(base + path, {
      method, redirect: 'manual',
      headers: { cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; '), ...(form ? { 'content-type': 'application/x-www-form-urlencoded' } : {}), ...headers },
      body: form ? new URLSearchParams(form).toString() : undefined,
    });
    for (const c of res.headers.getSetCookie()) {
      const [kv] = c.split(';');
      const i = kv.indexOf('=');
      jar[kv.slice(0, i)] = kv.slice(i + 1);
    }
    return { status: res.status, location: res.headers.get('location'), text: await res.text(), headers: res.headers };
  }
  const csrf = async (path) => (await req('GET', path)).text.match(/name="_csrf" value="([^"]+)"/)[1];
  return { get: (p) => req('GET', p), post: async (p, form, from = '/') => req('POST', p, { _csrf: await csrf(from), ...form }), raw: req };
}

let server, base, db;
test.before(async () => {
  db = openDb(':memory:');
  server = createApp(db).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

async function signup(role, email, extra = {}) {
  const c = client(base);
  await c.post('/register', { role, name: `Name ${email}`, email, password: 'long-password-1', consent: '1', company: role === 'employer' ? `Co ${email}` : '', ...extra }, '/register');
  return c;
}

async function postJob(emp, fields) {
  await emp.post('/employer/pledge', { agree: '1' }, '/dashboard');
  const r = await emp.post('/employer/jobs', { country: 'KE', work_type: 'full_time', ...fields }, '/dashboard');
  return Number(r.location.match(/\/jobs\/(\d+)/)[1]);
}

test('password reset: email sent, token works once, old sessions revoked', async () => {
  const c = await signup('seeker', 'reset@mail.test');
  outbox.length = 0;
  await c.post('/forgot', { email: 'reset@mail.test' }, '/forgot');
  const r0 = await c.post('/forgot', { email: 'nobody@mail.test' }, '/forgot');
  assert.match(r0.text, /If an account exists/, 'same answer for unknown email');
  assert.strictEqual(outbox.length, 1);
  const link = outbox[0].text.match(/\/reset\?token=(\S+)/);
  const token = link[1];

  let r = await c.post('/reset', { token, password: 'brand-new-pass-9' }, `/reset?token=${token}`);
  assert.strictEqual(r.location, '/login?ok=reset');
  r = await c.get('/dashboard');
  assert.strictEqual(r.status, 302, 'session revoked after reset');
  r = await c.get(`/reset?token=${token}`);
  assert.strictEqual(r.status, 400, 'token single-use');
  r = await c.post('/login', { email: 'reset@mail.test', password: 'brand-new-pass-9' }, '/login');
  assert.strictEqual(r.location, '/dashboard');
});

test('application emails go to employer and, on status change, to seeker', async () => {
  const emp = await signup('employer', 'boss@co.test');
  const jobId = await postJob(emp, { title: 'Plant Manager', description: 'Run the plant.' });
  const seeker = await signup('seeker', 'worker@mail.test');
  outbox.length = 0;
  await seeker.post(`/jobs/${jobId}/apply`, { cover_note: 'hi' }, `/jobs/${jobId}`);
  assert.strictEqual(outbox.at(-1).to, 'boss@co.test');
  assert.match(outbox.at(-1).subject, /Plant Manager/);

  const page = await emp.get(`/employer/jobs/${jobId}/applicants`);
  const appId = page.text.match(/\/employer\/applications\/(\d+)\/status/)[1];
  await emp.post(`/employer/applications/${appId}/status`, { status: 'interview' }, '/dashboard');
  assert.strictEqual(outbox.at(-1).to, 'worker@mail.test');
  assert.match(outbox.at(-1).text, /Interview/);
});

test('job alert digest emails new matching jobs once, and unsubscribe works', async () => {
  const seeker = await signup('seeker', 'alerts@mail.test');
  let r = await seeker.post('/alerts', { q: 'geologist', country: 'KE' }, '/jobs');
  assert.match(r.location, /ok=alert/);
  db.prepare("UPDATE job_alerts SET last_sent_at = datetime('now', '-1 hour')").run();

  const emp = await signup('employer', 'mine@co.test');
  await postJob(emp, { title: 'Senior Geologist', description: 'Exploration work.' });
  await postJob(emp, { title: 'Driver', description: 'Drive trucks.' });

  outbox.length = 0;
  let res = await runDigest(db);
  const mine = outbox.filter((m) => m.to === 'alerts@mail.test');
  assert.strictEqual(mine.length, 1);
  assert.match(mine[0].text, /Senior Geologist/);
  assert.ok(!mine[0].text.includes('Driver'));

  outbox.length = 0;
  res = await runDigest(db);
  assert.strictEqual(outbox.filter((m) => m.to === 'alerts@mail.test').length, 0, 'no repeat');

  const token = mine[0].text.match(/unsubscribe\?token=(\S+)/)[1];
  await client(base).get(`/alerts/unsubscribe?token=${token}`);
  const left = db.prepare("SELECT COUNT(*) n FROM job_alerts a JOIN users u ON u.id=a.user_id WHERE u.email='alerts@mail.test'").get().n;
  assert.strictEqual(left, 0);
  assert.ok(res);
});

test('talent search requires verification and only shows opted-in seekers', async () => {
  const seeker = await signup('seeker', 'talent@mail.test');
  await seeker.post('/profile', { headline: 'Mining engineer', skills: 'blasting, surveying', years_experience: '28', country: 'ZA', visible_to_employers: '1' }, '/profile');
  const hidden = await signup('seeker', 'hidden@mail.test');
  await hidden.post('/profile', { headline: 'Mining engineer', skills: 'surveying', years_experience: '30', country: 'ZA' }, '/profile');

  const emp = await signup('employer', 'recruit@co.test');
  let r = await emp.get('/employer/talent?q=surveying');
  assert.match(r.text, /verified employers/);
  assert.ok(!r.text.includes('talent@mail.test'));

  db.prepare("UPDATE companies SET verified = 1 WHERE name = 'Co recruit@co.test'").run();
  r = await emp.get('/employer/talent?q=surveying&min=20');
  assert.ok(r.text.includes('talent@mail.test'));
  assert.ok(!r.text.includes('hidden@mail.test'), 'opted-out seeker hidden');
});

test('account export and deletion', async () => {
  const c = await signup('seeker', 'leaver@mail.test');
  let r = await c.get('/account/export');
  const data = JSON.parse(r.text);
  assert.strictEqual(data.account.email, 'leaver@mail.test');
  assert.ok(!JSON.stringify(data).includes('password_hash'));

  r = await c.post('/account/delete', { password: 'wrong-password' }, '/account');
  assert.strictEqual(r.status, 401);
  r = await c.post('/account/delete', { password: 'long-password-1' }, '/account');
  assert.strictEqual(r.location, '/?ok=deleted');
  assert.strictEqual(db.prepare("SELECT COUNT(*) n FROM users WHERE email='leaver@mail.test'").get().n, 0);
});

test('payments: webhook signature, amount check, idempotent fulfilment', async () => {
  process.env.PAYSTACK_SECRET_KEY = 'sk_test_dummy';
  process.env.FEATURE_PRICE = '1500000';
  process.env.PAYMENT_CURRENCY = 'NGN';
  const emp = await signup('employer', 'pay@co.test');
  const jobId = await postJob(emp, { title: 'Head of Audit', description: 'Audit things.' });
  const company = db.prepare("SELECT id FROM companies WHERE name = 'Co pay@co.test'").get();

  const ref = 'feat_test_1';
  db.prepare("INSERT INTO payments (company_id, job_id, product, provider, reference, amount, currency) VALUES (?, ?, 'feature_30', 'paystack', ?, 1500000, 'NGN')").run(company.id, jobId, ref);

  const body = JSON.stringify({ event: 'charge.success', data: { reference: ref, amount: 1500000, currency: 'NGN' } });
  const sig = crypto.createHmac('sha512', 'sk_test_dummy').update(body).digest('hex');

  let r = await fetch(`${base}/webhooks/paystack`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-paystack-signature': 'bad' }, body });
  assert.strictEqual(r.status, 401);
  r = await fetch(`${base}/webhooks/paystack`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-paystack-signature': sig }, body });
  assert.strictEqual(r.status, 200);

  const job = db.prepare('SELECT featured_until FROM jobs WHERE id = ?').get(jobId);
  assert.ok(job.featured_until > new Date().toISOString().replace('T', ' '));
  assert.strictEqual(payments.fulfil(db, ref, { amount: 1500000, currency: 'NGN' }).already, true);
  const after = db.prepare('SELECT featured_until FROM jobs WHERE id = ?').get(jobId);
  assert.strictEqual(after.featured_until, job.featured_until, 'second delivery does not extend again');

  db.prepare("INSERT INTO payments (company_id, job_id, product, provider, reference, amount, currency) VALUES (?, ?, 'feature_30', 'paystack', 'feat_test_2', 1500000, 'NGN')").run(company.id, jobId);
  assert.strictEqual(payments.fulfil(db, 'feat_test_2', { amount: 100, currency: 'NGN' }).ok, false, 'underpayment rejected');

  r = await emp.get(`/employer/jobs/${jobId}/feature`);
  assert.match(r.text, /Pay securely with Paystack/);
  delete process.env.PAYSTACK_SECRET_KEY;
  r = await emp.get(`/employer/jobs/${jobId}/feature`);
  assert.match(r.text, /not switched on yet/);
});

test('admin can verify a company', async () => {
  db.prepare("INSERT INTO users (email, password_hash, role, name) VALUES ('root@admin.test', ?, 'admin', 'Root')").run(hashPassword('admin-password-1'));
  const admin = client(base);
  await admin.post('/login', { email: 'root@admin.test', password: 'admin-password-1' }, '/login');
  let r = await admin.get('/admin');
  assert.match(r.text, /Companies waiting for verification/);
  const id = r.text.match(/\/admin\/companies\/(\d+)\/verify/)[1];
  await admin.post(`/admin/companies/${id}/verify`, {}, '/admin');
  assert.strictEqual(db.prepare('SELECT verified FROM companies WHERE id = ?').get(id).verified, 1);
});
