'use strict';
// SIGNUPS=off: public ads board with no visitor accounts (the free-hosting launch mode).
process.env.MARKET = 'EG';
process.env.SIGNUPS = 'off';
const test = require('node:test');
const assert = require('node:assert');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

test('no sign-up anywhere; jobs still browsable; owner can log in', async () => {
  const db = openDb(':memory:');
  db.prepare("INSERT INTO users (email, password_hash, role, name) VALUES ('o@x.test', ?, 'admin', 'O')").run(require('../src/auth').hashPassword('owner-pass-123'));
  const server = createApp(db).listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const home = await (await fetch(base + '/')).text();
    assert.ok(!home.includes('href="/register'), 'no register links');
    assert.match(home, /هننشره مجانًا/);
    assert.strictEqual((await fetch(base + '/register', { redirect: 'manual' })).status, 302);
    assert.strictEqual((await fetch(base + '/employers', { redirect: 'manual' })).status, 302);
    assert.strictEqual((await fetch(base + '/jobs')).status, 200);
    assert.strictEqual((await fetch(base + '/login')).status, 200);
  } finally { server.close(); }
});
