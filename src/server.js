'use strict';
const config = require('./config');
const { openDb } = require('./db');
const { createApp } = require('./app');

const db = openDb(config.dbPath);
// Remove expired sessions at startup and once a day.
const purge = () => db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(new Date().toISOString());
purge();
setInterval(purge, 864e5).unref();

createApp(db).listen(config.port, () => {
  console.log(`${config.brand.name} listening on ${config.baseUrl} (port ${config.port})`);
});
