'use strict';
// Egypt-only mode (the default) and automatic publishing of newspaper / pasted ads.
process.env.MARKET = 'EG';
process.env.AUTO_INGEST_HOURS = '0';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { splitText, extractAd, groupBlocks } = require('../src/ads/extract');
const { scamCheck } = require('../src/ads/scam');
const { publishText, publishFile } = require('../src/ads/publish');
const { watchList, datedUrl } = require('../src/ads/watch');
const { COUNTRIES } = require('../src/i18n');
const config = require('../src/config');

const PASTED = `مطلوب محاسب
شركة النيل للتجارة تطلب محاسب خبرة ١٥ سنة للعمل بالقاهرة. للتواصل: ٠١٠٠١٢٣٤٥٦٧

VACANCY: SENIOR ACCOUNTANT
Delta Foods Co. seeks an experienced accountant for its Alexandria office. 10+ years experience in audit. Send CV to jobs@deltafoods.example

SALES REPRESENTATIVES WANTED
Leading FMCG company in Giza. Candidates must be aged 22-30. Apply at hr@fmcg.example
----
مطلوب مندوبين مبيعات
شركة كبرى بالجيزة. رسوم تسجيل ٥٠٠ جنيه تدفع فودافون كاش. للتواصل ٠١١١١١١١١١١

DRIVER WANTED
Transport company in Dubai is hiring drivers. Apply: fleet@dubai.example

City news: the new metro line opens next week in Cairo.`;

test('Egypt mode: one country, Arabic first', () => {
  assert.deepStrictEqual(COUNTRIES, ['EG']);
  assert.strictEqual(config.defaultLang, 'ar');
  assert.deepStrictEqual(config.languages, ['ar', 'en']);
});

test('splits pasted classifieds into separate ads and reads the fields', () => {
  const ads = splitText(PASTED);
  assert.strictEqual(ads.length, 6);
  const first = extractAd(ads[0]);
  assert.strictEqual(first.title, 'محاسب');
  assert.strictEqual(first.company, 'شركة النيل للتجارة');
  assert.strictEqual(first.country, 'EG');
  assert.deepStrictEqual(first.contact.phones, ['01001234567']);
  const second = extractAd(ads[1]);
  assert.strictEqual(second.title, 'Senior Accountant');
  assert.strictEqual(second.company, 'Delta Foods Co.');
  assert.deepStrictEqual(second.contact.emails, ['jobs@deltafoods.example']);
  assert.strictEqual(extractAd(ads[5]), null, 'news item is not a job ad');
});

test('scam screen catches fees in Arabic and English', () => {
  assert.ok(scamCheck('رسوم تسجيل ٥٠٠ جنيه تدفع فودافون كاش').scam);
  assert.ok(scamCheck('Pay a registration fee of 300 EGP before the interview').scam);
  assert.ok(!scamCheck('Salary 15,000 EGP per month plus medical insurance').scam);
});

test('auto-publish: age-limited, scam, foreign and non-ads are dropped; contact-only ads go live', () => {
  const db = openDb(':memory:');
  const r = publishText(db, PASTED, { source: 'Al-Wasit', sourceRef: 'Al-Wasit, 2026-12-05' });
  assert.strictEqual(r.found, 6);
  assert.strictEqual(r.imported, 2);
  assert.strictEqual(r.excludedAge, 1);
  assert.strictEqual(r.excludedScam, 1);
  assert.strictEqual(r.skipped, 1, 'Dubai job is outside Egypt');
  assert.strictEqual(r.notAds, 1);
  const rows = db.prepare("SELECT title, country, external_url, apply_contact, source_ref FROM jobs WHERE status='open' ORDER BY id").all();
  assert.deepStrictEqual(rows.map((x) => x.title), ['محاسب', 'Senior Accountant']);
  assert.ok(rows.every((x) => x.country === 'EG' && x.external_url === null && x.apply_contact && x.source_ref === 'Al-Wasit, 2026-12-05'));
  // Same page again tomorrow: nothing duplicated.
  const again = publishText(db, PASTED, { source: 'Al-Wasit' });
  assert.strictEqual(again.imported, 2);
  assert.strictEqual(db.prepare('SELECT COUNT(*) n FROM jobs').get().n, 2);
});

test('OCR blocks: a heading block joins the body block under it', () => {
  const ads = groupBlocks([
    { text: 'VACANCY: STORE MANAGER', bbox: { x0: 10, y0: 10, x1: 300, y1: 40 } },
    { text: 'Cairo supermarket chain seeks a store manager. Apply: hr@shop.example', bbox: { x0: 10, y0: 50, x1: 400, y1: 120 } },
    { text: 'مطلوب سائق', bbox: { x0: 500, y0: 10, x1: 700, y1: 40 } },
    { text: 'شركة نقل بالقاهرة تطلب سائق خبرة. للتواصل ٠١٢٢٢٢٢٢٢٢٢', bbox: { x0: 500, y0: 48, x1: 800, y1: 120 } },
  ]);
  assert.strictEqual(ads.length, 2);
  assert.match(ads[0], /STORE MANAGER[\s\S]*hr@shop/);
});

test('digital PDF of a classifieds page is read and published', async () => {
  const db = openDb(':memory:');
  const r = await publishFile(db, fs.readFileSync(path.join(__dirname, 'fixtures', 'classifieds.pdf')), { source: 'Test paper' });
  // Fixture: Cairo accountant (ok), Alexandria sales aged 22-30 (age), Riyadh and Casablanca (outside Egypt).
  assert.strictEqual(r.imported, 1);
  assert.strictEqual(r.excludedAge, 1);
  assert.match(db.prepare('SELECT title FROM jobs').get().title, /Accountant/i);
});

test('scanned page (image) is OCR\'d and published', { timeout: 180000 }, async () => {
  const db = openDb(':memory:');
  const r = await publishFile(db, fs.readFileSync(path.join(__dirname, 'fixtures', 'classifieds.png')), { source: 'Scan' });
  await require('../src/ads/ocr').shutdown();
  assert.ok(r.found >= 4, `found ${r.found}`);
  assert.strictEqual(r.imported, 1);
  assert.strictEqual(r.excludedAge, 1);
});

test('watch list parsing and dated e-paper links', () => {
  assert.deepStrictEqual(watchList('Paper|https://x.example/{YYYY}/{MM}/{DD}.pdf; http://insecure.example/a.pdf'), [{ name: 'Paper', url: 'https://x.example/{YYYY}/{MM}/{DD}.pdf' }]);
  assert.strictEqual(datedUrl('https://x/{YYYY}-{MM}-{DD}.pdf', new Date('2026-12-05T23:30:00Z')), 'https://x/2026-12-06.pdf', 'Cairo time');
});

test('owner publishes by pasting; reports auto-hide an ad', async () => {
  const db = openDb(':memory:');
  const { hashPassword } = require('../src/auth');
  db.prepare("INSERT INTO users (email, password_hash, role, name) VALUES ('owner@x.test', ?, 'admin', 'Owner')").run(hashPassword('owner-pass-123'));
  const server = createApp(db).listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const jar = {};
  const req = async (method, p, body, headers = {}) => {
    const res = await fetch(base + p, { method, redirect: 'manual', body, headers: { cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; '), ...headers } });
    for (const c of res.headers.getSetCookie()) { const [kv] = c.split(';'); const i = kv.indexOf('='); jar[kv.slice(0, i)] = kv.slice(i + 1); }
    return { status: res.status, text: await res.text() };
  };
  const csrf = async (p) => (await req('GET', p)).text.match(/name="_csrf" value="([^"]+)"/)[1];
  const form = (o) => [new URLSearchParams(o).toString(), { 'content-type': 'application/x-www-form-urlencoded' }];
  try {
    let r = await req('GET', '/');
    assert.match(r.text, /<html lang="ar" dir="rtl">/, 'Arabic by default');
    r = await req('POST', '/login', ...form({ _csrf: await csrf('/login'), email: 'owner@x.test', password: 'owner-pass-123' }));
    assert.strictEqual(r.status, 302);
    const page = (await req('GET', '/admin/ads')).text;
    const action = page.match(/action="(\/admin\/ads\?_csrf=[^"]+)"/)[1].replace(/&amp;/g, '&');
    const fd = new FormData();
    fd.set('source', 'الوسيط ٥ ديسمبر');
    fd.set('text', PASTED);
    r = await req('POST', action, fd);
    assert.strictEqual(r.status, 200);
    assert.match(r.text, /نُشرت: 2/);
    const fdBad = new FormData(); fdBad.set('text', PASTED);
    r = await req('POST', '/admin/ads', fdBad);
    assert.strictEqual(r.status, 403, 'upload without CSRF token is refused');

    const job = db.prepare("SELECT id FROM jobs WHERE status='open' ORDER BY id LIMIT 1").get();
    r = await req('GET', `/jobs/${job.id}`);
    assert.match(r.text, /tel:01001234567/);
    assert.match(r.text, /الوسيط/);
    // Three different people report it: hidden without anyone intervening.
    for (let i = 0; i < 3; i++) {
      db.prepare("INSERT INTO reports (job_id, reason, reporter_key) VALUES (?, 'scam', ?)").run(job.id, `k${i}`);
    }
    for (const k of Object.keys(jar)) delete jar[k];
    r = await req('POST', `/jobs/${job.id}/report`, ...form({ _csrf: await csrf(`/jobs/${job.id}`), reason: 'scam' }));
    assert.strictEqual(db.prepare('SELECT status FROM jobs WHERE id = ?').get(job.id).status, 'removed');
  } finally { server.close(); }
});
