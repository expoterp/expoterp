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
// Remove expired sessions at startup and once a day.
const purge = () => db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(new Date().toISOString());
purge();
setInterval(purge, 864e5).unref();

createApp(db).listen(config.port, () => {
  console.log(`${config.brand.name} listening on ${config.baseUrl} (port ${config.port})`);
});
