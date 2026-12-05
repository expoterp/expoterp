'use strict';
const crypto = require('node:crypto');
const config = require('./config');

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

function verifyPassword(password, stored) {
  const [alg, saltHex, hashHex] = String(stored).split('$');
  if (alg !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return crypto.timingSafeEqual(expected, actual);
}

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

function createSession(db, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + config.sessionDays * 864e5).toISOString();
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(sha256(token), userId, expires);
  return token;
}

function destroySession(db, token) {
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token));
}

function userForToken(db, token) {
  if (!token) return null;
  return db.prepare(`
    SELECT u.id, u.email, u.role, u.name FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ?`).get(sha256(token), new Date().toISOString()) || null;
}

/** CSRF token bound to the session (or to an anonymous cookie before login). */
function csrfFor(sessionToken) {
  return crypto.createHmac('sha256', config.sessionSecret).update(`csrf:${sessionToken}`).digest('base64url');
}

function csrfValid(sessionToken, supplied) {
  if (!sessionToken || typeof supplied !== 'string') return false;
  const a = Buffer.from(csrfFor(sessionToken));
  const b = Buffer.from(supplied);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Very small in-memory rate limiter for login/registration (per IP). */
const buckets = new Map();
function rateLimited(key, max = 10, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  const b = buckets.get(key) || { n: 0, reset: now + windowMs };
  if (now > b.reset) { b.n = 0; b.reset = now + windowMs; }
  b.n += 1;
  buckets.set(key, b);
  return b.n > max;
}

module.exports = { hashPassword, verifyPassword, createSession, destroySession, userForToken, csrfFor, csrfValid, rateLimited };
