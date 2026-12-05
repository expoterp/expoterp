'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { importJobs } = require('../src/ingest/index');
const { locateCountry, remoteEligible } = require('../src/ingest/sources');

// Minimal cookie-keeping HTTP client against a real server on a random port.
function client(base) {
  const jar = {};
  const cookieHeader = () => Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ');
  async function req(method, path, form) {
    const res = await fetch(base + path, {
      method, redirect: 'manual',
      headers: { cookie: cookieHeader(), ...(form ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) },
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
  return {
    get: (p) => req('GET', p),
    post: async (p, form, from = '/') => req('POST', p, { _csrf: await csrf(from), ...form }),
    raw: req,
  };
}

let server, base, db;
test.before(async () => {
  db = openDb(':memory:');
  server = createApp(db).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

test('home page renders with security headers', async () => {
  const c = client(base);
  const r = await c.get('/');
  assert.strictEqual(r.status, 200);
  assert.match(r.text, /Your experience is your strength/);
  assert.match(r.headers.get('content-security-policy'), /script-src 'self'/);
});

test('Arabic switches direction to RTL', async () => {
  const c = client(base);
  await c.get('/lang/ar?next=/');
  const r = await c.get('/');
  assert.match(r.text, /<html lang="ar" dir="rtl">/);
});

test('POST without CSRF token is rejected', async () => {
  const c = client(base);
  await c.get('/');
  const r = await c.raw('POST', '/register', { role: 'seeker', name: 'x', email: 'x@y.com', password: '1234567890', consent: '1' });
  assert.strictEqual(r.status, 403);
});

test('employer flow: pledge required, age limits blocked, clean job published, seeker applies', async () => {
  const emp = client(base);
  let r = await emp.post('/register', { role: 'employer', name: 'Amina', company: 'Acme Ltd', email: 'hr@acme.test', password: 'correct-horse-1', consent: '1' }, '/register');
  assert.strictEqual(r.status, 302);

  r = await emp.get('/employer/jobs/new');
  assert.match(r.text, /Age-Inclusive Pledge/);
  r = await emp.post('/employer/jobs', { title: 'Accountant', description: 'Do accounts', country: 'EG' }, '/dashboard');
  assert.strictEqual(r.status, 400, 'cannot post before pledge');

  r = await emp.post('/employer/pledge', { agree: '1' }, '/dashboard');
  assert.strictEqual(r.status, 302);

  r = await emp.post('/employer/jobs', { title: 'Accountant', description: 'Candidates must be aged 25-35.', country: 'EG' }, '/dashboard');
  assert.strictEqual(r.status, 422);
  assert.match(r.text, /aged 25-35/);

  r = await emp.post('/employer/jobs', { title: 'Senior Accountant', description: 'Ten years of experience welcome.', country: 'EG', city: 'Cairo', work_type: 'full_time' }, '/dashboard');
  assert.strictEqual(r.status, 302);
  const jobPath = r.location.split('?')[0];

  r = await emp.get(jobPath);
  assert.match(r.text, /application\/ld\+json/);
  assert.match(r.text, /Age-Inclusive Employer/);

  const seeker = client(base);
  r = await seeker.post('/register', { role: 'seeker', name: 'Kofi', email: 'kofi@mail.test', password: 'another-pass-2', consent: '1' }, '/register');
  assert.strictEqual(r.location, '/profile');
  r = await seeker.post(`${jobPath}/apply`, { cover_note: '20 years in audit.' }, jobPath);
  assert.match(r.location, /ok=applied/);
  r = await seeker.get('/dashboard');
  assert.match(r.text, /Senior Accountant/);

  r = await emp.get(`${jobPath.replace('/jobs/', '/employer/jobs/')}/applicants`);
  assert.match(r.text, /Kofi/);
  assert.match(r.text, /20 years in audit/);

  // A seeker cannot view another employer's applicants.
  r = await seeker.get(`${jobPath.replace('/jobs/', '/employer/jobs/')}/applicants`);
  assert.strictEqual(r.status, 403);
});

test('search finds the job and escapes user input', async () => {
  const c = client(base);
  let r = await c.get('/jobs?q=accountant&country=EG');
  assert.match(r.text, /Senior Accountant/);
  r = await c.get('/jobs?q=%3Cscript%3Ealert(1)%3C%2Fscript%3E');
  assert.ok(!r.text.includes('<script>alert(1)</script>'));
});

test('login rejects wrong password and accepts right one', async () => {
  const c = client(base);
  let r = await c.post('/login', { email: 'hr@acme.test', password: 'wrong-password' }, '/login');
  assert.strictEqual(r.status, 401);
  r = await c.post('/login', { email: 'hr@acme.test', password: 'correct-horse-1', next: '//evil.com' }, '/login');
  assert.strictEqual(r.location, '/dashboard', 'open redirect blocked');
});

test('importer excludes age-restricted listings', () => {
  const r = importJobs(db, 'TestFeed', [
    { external_id: '1', title: 'Project Manager', description: '<p>Lead projects across Africa.</p>', company: 'X', url: 'https://example.com/1', country: 'WW', remote: 1 },
    { external_id: '2', title: 'Sales Rep', description: 'Applicants must be under 30 years old.', company: 'Y', url: 'https://example.com/2', country: 'WW', remote: 1 },
    { external_id: '3', title: 'Bad link', description: 'x', company: 'Z', url: 'javascript:alert(1)' },
  ]);
  assert.deepStrictEqual(r, { fetched: 3, imported: 1, excludedAge: 1, excludedScam: 0, skipped: 1, duplicates: 0, expired: 0 });
  const rows = db.prepare("SELECT title FROM jobs WHERE source='TestFeed'").all();
  assert.deepStrictEqual(rows.map((x) => x.title), ['Project Manager']);
});

test('location helpers', () => {
  assert.strictEqual(locateCountry('Cairo, Egypt'), 'EG');
  assert.strictEqual(locateCountry('USA only'), null);
  assert.strictEqual(remoteEligible('Worldwide'), true);
  assert.strictEqual(remoteEligible('USA only'), false);
});
