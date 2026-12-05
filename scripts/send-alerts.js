'use strict';
const config = require('../src/config');
const { openDb } = require('../src/db');
const { runDigest } = require('../src/alerts');

runDigest(openDb(config.dbPath)).then((r) => {
  console.log(`Job alerts: ${r.alerts} checked, ${r.sent} emails sent`);
}).catch((e) => { console.error(e); process.exit(1); });
