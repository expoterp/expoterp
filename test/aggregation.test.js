'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { openDb } = require('../src/db');
const { importJobs } = require('../src/ingest/index');
const { runAll } = require('../src/ingest/pipeline');
const { parseFeed, cleanBoard } = require('../src/ingest/employers');
const { fingerprint, stripHtml } = require('../src/ingest/normalize');

const job = (id, title, extra = {}) => ({ external_id: id, title, description: 'Good role.', company: 'Acme Ltd', url: `https://ex.com/${id}`, country: 'KE', ...extra });

test('fingerprint ignores case, punctuation and company suffixes', () => {
  assert.strictEqual(fingerprint({ title: 'Senior Accountant!', company: 'Acme Ltd.', country: 'ke' }), fingerprint({ title: 'senior  accountant', company: 'ACME', country: 'KE' }));
});

test('stripHtml decodes entity-escaped HTML (Greenhouse style)', () => {
  assert.strictEqual(stripHtml('&lt;p&gt;Lead &amp;amp; grow&lt;/p&gt;&lt;ul&gt;&lt;li&gt;Budget&lt;/li&gt;&lt;/ul&gt;'), 'Lead & grow\n\n• Budget');
});

test('same job from two aggregators is stored once', () => {
  const db = openDb(':memory:');
  importJobs(db, 'Jooble', [job('a1', 'Plant Manager')]);
  const r = importJobs(db, 'Adzuna', [job('z9', 'Plant manager', { company: 'ACME Limited' })]);
  assert.strictEqual(r.duplicates, 1);
  assert.strictEqual(db.prepare("SELECT COUNT(*) n FROM jobs WHERE status='open'").get().n, 1);
});

test('employer feed outranks an aggregator copy of the same job', () => {
  const db = openDb(':memory:');
  db.prepare("INSERT INTO users (id, email, password_hash, role, name) VALUES (1, 'a@b.c', 'x', 'employer', 'A')").run();
  db.prepare("INSERT INTO companies (id, owner_id, name) VALUES (7, 1, 'Acme Ltd')").run();
  importJobs(db, 'Jooble', [job('a1', 'Plant Manager')]);
  const r = importJobs(db, 'Greenhouse', [job('g1', 'Plant Manager', { company: '' })], { companyId: 7, company: 'Acme Ltd' });
  assert.strictEqual(r.imported, 1);
  const open = db.prepare("SELECT source, company_id FROM jobs WHERE status='open'").all().map((x) => ({ ...x }));
  assert.deepStrictEqual(open, [{ source: 'Greenhouse', company_id: 7 }]);
});

test('jobs missing from the latest full feed are closed; removed jobs stay removed', () => {
  const db = openDb(':memory:');
  importJobs(db, 'Jooble', [job('a1', 'Job A'), job('a2', 'Job B')]);
  db.prepare("UPDATE jobs SET status='removed' WHERE external_id='a1'").run();
  const r = importJobs(db, 'Jooble', [job('a1', 'Job A')]);
  assert.strictEqual(r.expired, 1);
  const rows = db.prepare('SELECT external_id, status FROM jobs ORDER BY external_id').all().map((x) => ({ ...x }));
  assert.deepStrictEqual(rows, [{ external_id: 'a1', status: 'removed' }, { external_id: 'a2', status: 'closed' }]);
});

test('parses Indeed-style XML and JSON employer feeds', () => {
  const xml = `<source><job><title><![CDATA[Chief Engineer]]></title><referencenumber>X1</referencenumber><url>https://e.com/x1</url>
    <city>Lagos</city><country>NG</country><description><![CDATA[<p>Lead the plant.</p>]]></description><jobtype>contract</jobtype></job></source>`;
  const [a] = parseFeed(xml);
  assert.deepStrictEqual([a.external_id, a.title, a.country, a.city, a.work_type], ['X1', 'Chief Engineer', 'NG', 'Lagos', 'contract']);
  const [b] = parseFeed(JSON.stringify([{ id: 5, title: 'Nurse', url: 'https://e.com/5', country: 'Kenya', description: 'Ward work' }]));
  assert.deepStrictEqual([b.external_id, b.country], ['5', 'KE']);
});

test('board names and feed URLs are validated (no internal addresses)', () => {
  assert.strictEqual(cleanBoard('greenhouse', 'acme-corp'), 'acme-corp');
  assert.strictEqual(cleanBoard('greenhouse', '../etc'), null);
  assert.strictEqual(cleanBoard('feed', 'http://e.com/jobs.xml'), null);
  assert.strictEqual(cleanBoard('feed', 'https://127.0.0.1/x'), null);
  assert.ok(cleanBoard('feed', 'https://e.com/jobs.xml'));
});

test('pipeline runs sources in parallel, isolates failures, only for verified employers', async () => {
  const db = openDb(':memory:');
  db.prepare("INSERT INTO users (id, email, password_hash, role, name) VALUES (1,'a@b.c','x','employer','A'), (2,'d@e.f','x','employer','B')").run();
  db.prepare("INSERT INTO companies (id, owner_id, name, verified, ats_provider, ats_board) VALUES (1, 1, 'Good Co', 1, 'greenhouse', 'goodco'), (2, 2, 'Unverified', 0, 'lever', 'nope')").run();
  process.env.INGEST_SOURCES = 'jooble';
  process.env.JOOBLE_API_KEY = 'k';
  process.env.JOOBLE_QUERIES = '@Kenya';
  const realFetch = global.fetch;
  const calls = [];
  global.fetch = async (url) => {
    calls.push(String(url));
    if (String(url).includes('jooble')) return new Response('oops', { status: 400 });
    if (String(url).includes('greenhouse')) return Response.json({ jobs: [
      { id: 11, title: 'Operations Director', absolute_url: 'https://boards.greenhouse.io/goodco/jobs/11', location: { name: 'Nairobi, Kenya' }, content: '&lt;p&gt;Run operations.&lt;/p&gt;' },
      { id: 12, title: 'Sales Lead', absolute_url: 'https://boards.greenhouse.io/goodco/jobs/12', location: { name: 'Nairobi' }, content: 'Applicants must be under 30 years old.' },
    ] });
    throw new Error('unexpected ' + url);
  };
  try {
    const results = await runAll(db);
    assert.ok(!calls.some((u) => u.includes('lever')), 'unverified company not fetched');
    assert.ok(results.some((r) => r.error && /HTTP 400/.test(r.error)), 'failed source reported');
    const gh = results.find((r) => r.source.startsWith('Greenhouse'));
    assert.strictEqual(gh.imported, 1);
    assert.strictEqual(gh.excludedAge, 1);
    const j = db.prepare("SELECT title, country, company_id, description FROM jobs WHERE status='open'").get();
    assert.deepStrictEqual({ ...j }, { title: 'Operations Director', country: 'KE', company_id: 1, description: 'Run operations.' });
  } finally {
    global.fetch = realFetch;
    delete process.env.INGEST_SOURCES; delete process.env.JOOBLE_API_KEY; delete process.env.JOOBLE_QUERIES;
  }
});
