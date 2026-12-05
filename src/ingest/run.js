'use strict';
// Usage: npm run ingest            (all enabled sources)
//        npm run ingest -- remotive
const config = require('../config');
const { openDb } = require('../db');
const { sources } = require('./sources');
const { importJobs } = require('./index');

(async () => {
  const db = openDb(config.dbPath);
  const wanted = process.argv.slice(2);
  let failures = 0;
  for (const [name, src] of Object.entries(sources)) {
    if (wanted.length && !wanted.includes(name)) continue;
    if (src.enabled && !src.enabled()) { console.log(`- ${name}: skipped (not configured)`); continue; }
    try {
      const items = await src.fetch();
      const r = importJobs(db, src.label, items);
      db.prepare('INSERT INTO ingest_log (source, fetched, imported, excluded_age) VALUES (?, ?, ?, ?)').run(src.label, r.fetched, r.imported, r.excludedAge);
      console.log(`- ${name}: fetched ${r.fetched}, imported ${r.imported}, excluded for age limits ${r.excludedAge}, skipped ${r.skipped}`);
    } catch (e) {
      failures++;
      db.prepare('INSERT INTO ingest_log (source, fetched, imported, excluded_age, error) VALUES (?, 0, 0, 0, ?)').run(src.label, String(e.message).slice(0, 300));
      console.error(`- ${name}: FAILED ${e.message}`);
    }
  }
  process.exit(failures ? 1 : 0);
})();
