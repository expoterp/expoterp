'use strict';
// Usage: npm run ingest            all enabled aggregators + all verified employers' connected feeds
//        npm run ingest -- jooble  one aggregator only
const config = require('../config');
const { openDb } = require('../db');
const { runAll } = require('./pipeline');

(async () => {
  const db = openDb(config.dbPath);
  const results = await runAll(db, { only: process.argv.slice(2) });
  for (const r of results) {
    console.log(r.error
      ? `- ${r.source}: FAILED ${r.error}`
      : `- ${r.source}: fetched ${r.fetched}, imported ${r.imported}, duplicates ${r.duplicates}, excluded for age limits ${r.excludedAge}, excluded as possible scams ${r.excludedScam || 0}, expired ${r.expired}, skipped ${r.skipped}`);
  }
  if (!results.length) console.log('No sources enabled. Set INGEST_SOURCES and keys in .env, or connect employer job boards.');
  await require('../ads/ocr').shutdown();
  process.exit(results.some((r) => r.error) ? 1 : 0);
})();
