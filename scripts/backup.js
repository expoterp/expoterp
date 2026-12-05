'use strict';
// Consistent online backup of the SQLite database. Keeps the newest 14 copies.
// Usage: npm run backup   (copy data/backups/ off the server regularly, too)
const fs = require('node:fs');
const path = require('node:path');
const config = require('../src/config');
const { openDb } = require('../src/db');

const dir = process.env.BACKUP_DIR || path.join(path.dirname(config.dbPath), 'backups');
fs.mkdirSync(dir, { recursive: true });
const file = path.join(dir, `app-${new Date().toISOString().replace(/[:.]/g, '-')}.db`);
const db = openDb(config.dbPath);
db.prepare('VACUUM INTO ?').run(file);
const all = fs.readdirSync(dir).filter((f) => /^app-.*\.db$/.test(f)).sort();
for (const old of all.slice(0, Math.max(0, all.length - 14))) fs.unlinkSync(path.join(dir, old));
console.log(`Backup written: ${file}`);
