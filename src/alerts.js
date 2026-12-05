'use strict';
const config = require('./config');
const { jobWhere } = require('./search');
const { sendMail } = require('./mailer');

/**
 * Email each job alert's owner the new matching jobs since the last digest.
 * Run daily: npm run alerts
 */
async function runDigest(db, { now = new Date() } = {}) {
  const alerts = db.prepare(`SELECT a.*, u.email, u.lang FROM job_alerts a JOIN users u ON u.id = a.user_id`).all();
  const stamp = now.toISOString().replace('T', ' ').slice(0, 19);
  let sent = 0;
  for (const a of alerts) {
    const q = JSON.parse(a.query_json);
    const { sql, params } = jobWhere(q, { since: a.last_sent_at });
    const jobs = db.prepare(`SELECT j.id, j.title, COALESCE(c.name, j.external_company) company FROM jobs j
      LEFT JOIN companies c ON c.id = j.company_id ${sql} ORDER BY j.created_at DESC LIMIT 20`).all(...params);
    if (jobs.length) {
      const list = jobs.map((j) => `• ${j.title}${j.company ? ` (${j.company})` : ''}\n  ${config.baseUrl}/jobs/${j.id}`).join('\n');
      const ok = await sendMail('alert_digest', {
        to: a.email, lang: a.lang,
        vars: {
          count: jobs.length, list,
          link: `${config.baseUrl}/jobs?${new URLSearchParams(q).toString()}`,
          unsubscribe: `${config.baseUrl}/alerts/unsubscribe?token=${a.unsubscribe_token}`,
        },
      });
      if (!ok) continue; // retry next run
      sent++;
    }
    db.prepare('UPDATE job_alerts SET last_sent_at = ? WHERE id = ?').run(stamp, a.id);
  }
  return { alerts: alerts.length, sent };
}

module.exports = { runDigest };
