'use strict';
/**
 * Paystack payments for employer upgrades (Nigeria, Ghana, South Africa, Kenya, Côte d'Ivoire, ...;
 * check Paystack's current country and currency list). Paystack has no monthly fee; it charges per
 * successful transaction (check current pricing).
 *
 * Environment:
 *   PAYSTACK_SECRET_KEY    sk_test_... while testing, sk_live_... in production
 *   PAYMENT_CURRENCY       e.g. NGN, GHS, ZAR, KES, USD (must be enabled on your Paystack account)
 *   FEATURE_PRICE          price of "feature a job for 30 days" in the currency's smallest unit
 *                          (e.g. 1500000 = 15,000.00 NGN)
 *
 * Flow: initialize -> employer pays on Paystack's page -> callback (we verify with Paystack's API)
 *       and webhook (signature-checked) both mark the payment paid. Fulfilment is idempotent.
 */
const crypto = require('node:crypto');

const API = 'https://api.paystack.co';

function settings() {
  const secret = process.env.PAYSTACK_SECRET_KEY || '';
  const price = parseInt(process.env.FEATURE_PRICE || '', 10);
  const currency = (process.env.PAYMENT_CURRENCY || '').toUpperCase();
  return { secret, price, currency, enabled: Boolean(secret && price > 0 && currency) };
}

const PRODUCTS = {
  feature_30: { days: 30 },
};

async function paystack(path, { method = 'GET', body } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: { Authorization: `Bearer ${settings().secret}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.status !== true) throw new Error(`Paystack ${path}: HTTP ${res.status} ${data.message || ''}`.trim());
  return data.data;
}

/** Create a pending payment and return the Paystack checkout URL. */
async function startFeaturePayment(db, { company, job, email, callbackUrl }) {
  const s = settings();
  if (!s.enabled) throw new Error('Payments are not configured');
  const reference = `feat_${job.id}_${crypto.randomBytes(8).toString('hex')}`;
  db.prepare('INSERT INTO payments (company_id, job_id, product, provider, reference, amount, currency) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(company.id, job.id, 'feature_30', 'paystack', reference, s.price, s.currency);
  const data = await paystack('/transaction/initialize', {
    method: 'POST',
    body: { email, amount: s.price, currency: s.currency, reference, callback_url: callbackUrl, metadata: { job_id: job.id, product: 'feature_30' } },
  });
  return data.authorization_url;
}

/**
 * Mark a payment paid and deliver the product. Safe to call twice (callback and webhook).
 * Checks that the amount and currency Paystack reports match what we charged.
 */
function fulfil(db, reference, { amount, currency }) {
  const p = db.prepare('SELECT * FROM payments WHERE reference = ?').get(reference);
  if (!p) return { ok: false, reason: 'unknown reference' };
  if (p.status === 'paid') return { ok: true, already: true, payment: p };
  if (Number(amount) !== p.amount || String(currency).toUpperCase() !== p.currency) {
    db.prepare("UPDATE payments SET status='failed' WHERE id=?").run(p.id);
    return { ok: false, reason: 'amount or currency mismatch' };
  }
  const days = PRODUCTS[p.product]?.days || 30;
  db.exec('BEGIN');
  try {
    db.prepare("UPDATE payments SET status='paid', paid_at=datetime('now') WHERE id=? AND status <> 'paid'").run(p.id);
    if (p.job_id) {
      db.prepare(`UPDATE jobs SET featured_until = datetime(
        CASE WHEN featured_until > datetime('now') THEN featured_until ELSE datetime('now') END, ?) WHERE id = ?`).run(`+${days} days`, p.job_id);
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  return { ok: true, payment: p };
}

/** Ask Paystack whether a transaction succeeded, then fulfil it. */
async function verifyAndFulfil(db, reference) {
  const data = await paystack(`/transaction/verify/${encodeURIComponent(reference)}`);
  if (data.status !== 'success') return { ok: false, reason: `status ${data.status}` };
  return fulfil(db, reference, { amount: data.amount, currency: data.currency });
}

/** Paystack signs webhooks with HMAC-SHA512 of the raw body using your secret key. */
function webhookSignatureValid(rawBody, signature, secret = settings().secret) {
  if (!secret || typeof signature !== 'string') return false;
  const expected = Buffer.from(crypto.createHmac('sha512', secret).update(rawBody).digest('hex'));
  const given = Buffer.from(signature);
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}

module.exports = { settings, startFeaturePayment, fulfil, verifyAndFulfil, webhookSignatureValid };
