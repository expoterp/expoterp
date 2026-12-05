'use strict';
/**
 * The aggregation pipeline. For each source's batch of normalized jobs:
 *   1. clean   strip HTML, check required fields and https/http links
 *   2. filter  drop age-limited or age-biased listings (EN/FR/AR)
 *   3. dedupe  the same job from several sources is kept once, preferring
 *              direct posts > employer-connected feeds > aggregators
 *   4. upsert  insert new jobs, refresh existing ones
 *   5. expire  close this source's jobs that are no longer in its feed
 */
const { detectAgeRestriction } = require('../ageFilter');
const { tx } = require('../db');
const { stripHtml, fingerprint } = require('./normalize');
const { scamCheck } = require('../ads/scam');
const config = require('../config');
const { COUNTRIES } = require('../i18n');

const isHttpUrl = (u) => { try { return ['http:', 'https:'].includes(new URL(u).protocol); } catch { return false; } };

// Higher rank wins when the same job arrives from several places.
const rank = (job) => (job.source === 'direct' ? 3 : job.company_id ? 2 : 1);

function toSqlDate(v) {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d) ? null : d.toISOString().replace('T', ' ').slice(0, 19);
}

/**
 * @param {object} opts
 * @param {number} [opts.companyId]  set for employer-connected feeds
 * @param {boolean} [opts.complete]  true if `items` is the source's full current list (enables expiry)
 * @param {string} [opts.company]    company name used for fingerprints of employer feeds
 */
function importJobs(db, source, items, { companyId = null, complete = true, company = '', sourceRef = '', defaultCountry = 'WW' } = {}) {
  const stats = { fetched: items.length, imported: 0, excludedAge: 0, excludedScam: 0, skipped: 0, duplicates: 0, expired: 0 };
  const seen = [];
  const myRank = companyId ? 2 : 1;

  const existing = db.prepare('SELECT id, status FROM jobs WHERE source = ? AND external_id = ?');
  const dupes = db.prepare(`SELECT id, source, company_id FROM jobs WHERE fingerprint = ? AND status = 'open' AND NOT (source = ? AND external_id = ?)`);
  const insert = db.prepare(`
    INSERT INTO jobs (source, external_id, company_id, title, description, external_company, external_url, country, city, remote, work_type,
      salary_min, salary_max, salary_currency, fingerprint, apply_contact, source_ref, created_at, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')), datetime('now', '+30 days'))`);
  const update = db.prepare(`UPDATE jobs SET title=?, description=?, external_url=?, country=?, city=?, remote=?, work_type=?, fingerprint=?,
    apply_contact=?, status='open', expires_at=datetime('now', '+30 days') WHERE id=?`);
  const close = db.prepare("UPDATE jobs SET status='closed' WHERE id=?");
  const remove = db.prepare("UPDATE jobs SET status='removed' WHERE source=? AND external_id=?");

  tx(db, () => {
    for (const raw of items) {
      const externalId = raw.external_id ? (companyId ? `${companyId}:${raw.external_id}` : String(raw.external_id)) : '';
      const description = stripHtml(raw.description).slice(0, 15000);
      const title = stripHtml(raw.title).slice(0, 140);
      // An ad needs a way to apply: a web link, or (for newspaper / pasted ads) an email or phone number.
      const contact = raw.contact && (raw.contact.emails?.length || raw.contact.phones?.length || raw.contact.urls?.length) ? JSON.stringify(raw.contact) : '';
      const url = isHttpUrl(raw.url) ? raw.url : contact ? null : undefined;
      if (!externalId || !title || !description || url === undefined) { stats.skipped++; continue; }
      const country = raw.country && raw.country !== 'WW' ? raw.country : defaultCountry;
      // Outside the market this site serves (Egypt by default): skip, unless it is remote work open to anyone.
      if (config.market.length && !COUNTRIES.includes(country) && !(raw.remote && country === 'WW')) { stats.skipped++; continue; }
      seen.push(externalId);

      const check = detectAgeRestriction(`${title}\n${description}`);
      if (check.restricted || check.biased) {
        stats.excludedAge++;
        remove.run(source, externalId); // in case an earlier version was imported
        continue;
      }

      if (scamCheck(`${title}\n${description}`).scam) {
        stats.excludedScam++;
        remove.run(source, externalId);
        continue;
      }

      const companyName = String(raw.company || company || '').slice(0, 120);
      const fp = fingerprint({ title, company: companyName, country });

      // Cross-source duplicates: keep the best-ranked copy.
      const others = dupes.all(fp, source, externalId);
      if (others.some((o) => rank(o) >= myRank)) { stats.duplicates++; continue; }
      for (const o of others) close.run(o.id); // we outrank them

      const row = existing.get(source, externalId);
      if (row) {
        if (row.status === 'removed') continue; // removed by a moderator: never revive
        update.run(title, description, url, country, String(raw.city || '').slice(0, 80), raw.remote ? 1 : 0, raw.work_type || 'full_time', fp, contact, row.id);
      } else {
        insert.run(source, externalId, companyId, title, description, companyName, url, country, String(raw.city || '').slice(0, 80),
          raw.remote ? 1 : 0, raw.work_type || 'full_time', raw.salary_min ?? null, raw.salary_max ?? null, raw.salary_currency || '', fp, contact, String(raw.source_ref || sourceRef).slice(0, 200), toSqlDate(raw.created_at));
      }
      stats.imported++;
    }

    if (complete) {
      const r = db.prepare(`UPDATE jobs SET status='closed' WHERE source = ? AND status = 'open'
        AND ${companyId ? 'company_id = ?' : 'company_id IS NULL AND ? IS NULL'}
        AND external_id NOT IN (SELECT value FROM json_each(?))`).run(source, companyId, JSON.stringify(seen));
      stats.expired = Number(r.changes);
    }
  });
  return stats;
}

module.exports = { importJobs, stripHtml };
