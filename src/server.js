'use strict';
const config = require('./config');
const { openDb } = require('./db');
const { createApp } = require('./app');

const db = openDb(config.dbPath);

if (config.demoMode && db.prepare('SELECT COUNT(*) n FROM jobs').get().n === 0) {
  // Load the fictional demo data. The seed script refuses demo data when NODE_ENV=production,
  // so it runs as a child process in development mode against the same database file.
  const { spawnSync } = require('node:child_process');
  const r = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', require('node:path').join(__dirname, '..', 'scripts', 'seed.js'), '--demo'], {
    env: { ...process.env, NODE_ENV: 'development' }, stdio: 'inherit',
  });
  if (r.status !== 0) console.error('Demo seed failed');
}
// The owner's account comes from ADMIN_EMAIL / ADMIN_PASSWORD, so a fresh database (e.g. after a
// restart on free hosting) always has the owner login back.
if (process.env.ADMIN_EMAIL && String(process.env.ADMIN_PASSWORD || '').length >= 10) {
  const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (!exists) {
    db.prepare("INSERT INTO users (email, password_hash, role, name, lang) VALUES (?, ?, 'admin', 'Owner', ?)")
      .run(email, require('./auth').hashPassword(process.env.ADMIN_PASSWORD), config.defaultLang);
  }
}
// Remove expired sessions at startup and once a day.
const purge = () => db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(new Date().toISOString());
purge();
setInterval(purge, 864e5).unref();

// Built-in robot: imports every enabled source and the watch list on its own, every AUTO_INGEST_HOURS
// (default 6). No cron or second server needed, so the site keeps filling itself with no one at the keyboard.
if (config.autoIngestHours > 0) {
  const { runAll } = require('./ingest/pipeline');
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      const results = await runAll(db);
      if (results.length) console.log(`[auto] ${results.map((r) => `${r.source}: +${r.imported || 0}${r.error ? ' FAILED' : ''}`).join('; ')}`);
      await require('./alerts').runDigest(db);
    } catch (e) { console.error('[auto] run failed:', e.message); } finally { running = false; }
  };
  setTimeout(tick, 60e3).unref();
  setInterval(tick, config.autoIngestHours * 3600e3).unref();
}

createApp(db).listen(config.port, () => {
  console.log(`${config.brand.name} listening on ${config.baseUrl} (port ${config.port})`);
});
