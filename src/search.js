'use strict';
const { COUNTRIES, WORK_TYPES } = require('./i18n');

/** Normalize raw query-string input into a safe job search query. */
function cleanQuery(raw = {}) {
  const q = {
    q: String(raw.q ?? '').trim().slice(0, 100),
    country: COUNTRIES.includes(raw.country) || raw.country === 'WW' ? raw.country : '',
    type: WORK_TYPES.includes(raw.type) ? raw.type : '',
    remote: raw.remote === '1' ? '1' : '',
  };
  return Object.fromEntries(Object.entries(q).filter(([, v]) => v));
}

/** WHERE clause for open jobs matching a cleaned query. Table aliases: j = jobs, c = companies. */
function jobWhere(q, { since } = {}) {
  const where = ["j.status = 'open'", "(j.expires_at IS NULL OR j.expires_at > datetime('now'))"];
  const params = [];
  if (q.q) {
    for (const term of q.q.split(/\s+/).filter(Boolean).slice(0, 6)) {
      where.push("(j.title LIKE ? ESCAPE '\\' OR j.description LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\' OR j.external_company LIKE ? ESCAPE '\\')");
      const like = `%${term.replace(/[\\%_]/g, (m) => '\\' + m)}%`;
      params.push(like, like, like, like);
    }
  }
  if (q.country) { where.push('j.country = ?'); params.push(q.country); }
  if (q.type) { where.push('j.work_type = ?'); params.push(q.type); }
  if (q.remote) where.push('j.remote = 1');
  if (since) { where.push('j.created_at > ?'); params.push(since); }
  return { sql: 'WHERE ' + where.join(' AND '), params };
}

module.exports = { cleanQuery, jobWhere };
