'use strict';
const { activeSources } = require('./sources');
const { PROVIDERS } = require('./employers');
const { importJobs } = require('./index');
const { watchList, processSource } = require('../ads/watch');
const config = require('../config');

/** Run tasks with at most `limit` in flight. One failing task never stops the others. */
async function pool(tasks, limit = 4) {
  const results = [];
  let i = 0;
  async function worker() {
    while (i < tasks.length) {
      const k = i++;
      results[k] = await tasks[k]();
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return results;
}

function log(db, source, r) {
  db.prepare('INSERT INTO ingest_log (source, fetched, imported, excluded_age, excluded_scam, duplicates, expired, error) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(source, r.fetched || 0, r.imported || 0, r.excludedAge || 0, r.excludedScam || 0, r.duplicates || 0, r.expired || 0, r.error ? String(r.error).slice(0, 300) : null);
}

/**
 * Fetch every enabled source in parallel, then import sequentially (SQLite writes are serialized).
 * Employer feeds run only for companies an admin has verified, unless AUTO_TRUST_EMPLOYERS=1.
 * WATCH_URLS (newspaper e-papers, classifieds pages, feeds) are read and published automatically.
 */
async function runAll(db, { only = [] } = {}) {
  const tasks = [];
  for (const [key, src] of activeSources()) {
    if (only.length && !only.includes(key)) continue;
    tasks.push(async () => ({ source: src.label, opts: {}, items: await src.fetch() }));
  }
  if (!only.length || only.includes('employers')) {
    const companies = db.prepare("SELECT id, name, ats_provider, ats_board FROM companies WHERE (verified = 1 OR ?) AND ats_provider <> '' AND ats_board <> ''").all(config.autoTrustEmployers ? 1 : 0);
    for (const c of companies) {
      const p = PROVIDERS[c.ats_provider];
      if (!p) continue;
      tasks.push(async () => ({ source: p.label, opts: { companyId: c.id, company: c.name }, items: await p.fetch(c.ats_board), name: `${p.label} (${c.name})` }));
    }
  }

  if (!only.length || only.includes('watch')) {
    for (const w of watchList()) {
      // OCR is heavy: these run here but are counted as already imported (they publish as they read).
      tasks.push(async () => ({ name: `Watch: ${w.name}`, done: await processSource(db, w) }));
    }
  }

  const fetched = await pool(tasks.map((task) => async () => {
    try { return await task(); } catch (e) { return { error: e.message, failedTask: task }; }
  }));

  const results = [];
  fetched.forEach((f, idx) => {
    if (f.done) {
      log(db, f.name, f.done);
      results.push({ source: f.name, ...f.done });
      return;
    }
    if (f.error) {
      const label = `task ${idx + 1}`;
      const r = { source: label, error: f.error };
      log(db, label, r);
      results.push(r);
      return;
    }
    const stats = importJobs(db, f.source, f.items, f.opts);
    log(db, f.name || f.source, stats);
    results.push({ source: f.name || f.source, ...stats });
  });
  return results;
}

module.exports = { runAll, pool };
