'use strict';
const { detectAgeRestriction } = require('../ageFilter');
const { tx } = require('../db');

const stripHtml = (s) => String(s || '')
  .replace(/<\s*(br|\/p|\/li|\/h\d)\s*\/?>/gi, '\n').replace(/<li[^>]*>/gi, '\n• ')
  .replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/\n{3,}/g, '\n\n').trim();

const isHttpUrl = (u) => { try { return ['http:', 'https:'].includes(new URL(u).protocol); } catch { return false; } };

/**
 * Store normalized jobs from one source. Jobs whose text contains an age limit
 * or age-biased wording are excluded. Returns counts.
 */
function importJobs(db, source, items) {
  let imported = 0, excludedAge = 0, skipped = 0;
  const upsert = db.prepare(`
    INSERT INTO jobs (source, external_id, title, description, external_company, external_url, country, city, remote, work_type,
      salary_min, salary_max, salary_currency, created_at, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')), datetime('now', '+30 days'))
    ON CONFLICT (source, external_id) DO UPDATE SET title=excluded.title, description=excluded.description, expires_at=excluded.expires_at
    WHERE jobs.status <> 'removed'`);
  const close = db.prepare("UPDATE jobs SET status='removed' WHERE source=? AND external_id=?");
  tx(db, () => {
    for (const j of items) {
      const description = stripHtml(j.description).slice(0, 15000);
      if (!j.external_id || !j.title || !description || !isHttpUrl(j.url)) { skipped++; continue; }
      const check = detectAgeRestriction(`${j.title}\n${description}`);
      if (check.restricted || check.biased) {
        excludedAge++;
        close.run(source, j.external_id); // in case an earlier version was imported
        continue;
      }
      let created = null;
      if (j.created_at) {
        const d = new Date(j.created_at);
        if (!isNaN(d)) created = d.toISOString().replace('T', ' ').slice(0, 19);
      }
      upsert.run(source, j.external_id, String(j.title).slice(0, 140), description, String(j.company || '').slice(0, 120), j.url,
        j.country || 'WW', String(j.city || '').slice(0, 80), j.remote ? 1 : 0, j.work_type || 'full_time',
        j.salary_min ?? null, j.salary_max ?? null, j.salary_currency || '', created);
      imported++;
    }
  });
  return { fetched: items.length, imported, excludedAge, skipped };
}

module.exports = { importJobs, stripHtml };
