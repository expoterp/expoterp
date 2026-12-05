'use strict';
// Usage:
//   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-long-password' npm run seed
//   npm run seed -- --demo      (adds clearly fictional demo employers, jobs and a seeker for local testing)
const crypto = require('node:crypto');
const config = require('../src/config');
const { openDb, tx } = require('../src/db');
const { hashPassword } = require('../src/auth');

const db = openDb(config.dbPath);

function ensureUser(email, password, role, name) {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return Number(existing.id);
  const r = db.prepare('INSERT INTO users (email, password_hash, role, name) VALUES (?, ?, ?, ?)').run(email, hashPassword(password), role, name);
  return Number(r.lastInsertRowid);
}

const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
let adminPassword = process.env.ADMIN_PASSWORD;
if (!adminPassword) {
  adminPassword = crypto.randomBytes(12).toString('base64url');
  console.log(`Generated admin password (save it now, it is not stored in plain text): ${adminPassword}`);
}
ensureUser(adminEmail, adminPassword, 'admin', 'Administrator');
console.log(`Admin account: ${adminEmail}`);

if (process.argv.includes('--demo')) {
  if (config.isProd) {
    console.error('Refusing to add demo data in production.');
    process.exit(1);
  }
  const demo = [
    { company: 'Demo Logistics Co. (fictional)', country: 'KE', jobs: [
      { title: 'Senior Fleet Operations Manager', city: 'Nairobi', work_type: 'full_time', min: 12, smin: 250000, smax: 350000, cur: 'KES',
        d: 'Lead a team of 40 drivers and dispatchers across East Africa.\n\nWe value long experience in logistics, safety and people management. Flexible start dates available.' },
      { title: 'Part-time Safety Trainer', city: 'Mombasa', work_type: 'part_time', min: 8,
        d: 'Train new drivers in road safety, two days per week.\n\nIdeal for experienced professionals who want a reduced schedule.' },
    ] },
    { company: 'Demo Health Partners (fictional)', country: 'EG', jobs: [
      { title: 'Hospital Administration Consultant', city: 'Cairo', work_type: 'consulting', min: 15,
        d: 'Advise our leadership on hospital operations and quality accreditation.\n\nThree-month engagement, renewable.' },
      { title: 'Clinical Mentor (Nursing)', city: 'Alexandria', work_type: 'flexible', min: 20, remote: 0,
        d: 'Mentor junior nurses on the ward. Flexible hours, chosen by you.' },
    ] },
    { company: 'Demo Finance Group (fictional)', country: 'AE', jobs: [
      { title: 'Chief Financial Officer', city: 'Dubai', work_type: 'full_time', min: 20, smin: 60000, smax: 85000, cur: 'AED',
        d: 'Own financial strategy, reporting and audit for a regional group with operations in five countries.' },
      { title: 'Remote Bookkeeper (Arabic / English)', city: '', work_type: 'part_time', min: 5, remote: 1,
        d: 'Maintain accounts for small clients across the GCC. Fully remote, 20 hours a week.' },
    ] },
    { company: 'Demo Agro Cooperative (fictional)', country: 'NG', jobs: [
      { title: 'Agronomy Field Advisor', city: 'Kaduna', work_type: 'contract', min: 10,
        d: 'Support smallholder farmers with crop planning and soil health. 12-month contract with travel.' },
    ] },
    { company: 'Demo Education Trust (fictional)', country: 'MA', jobs: [
      { title: 'Conseiller pédagogique senior', city: 'Casablanca', work_type: 'full_time', min: 10,
        d: "Accompagner les enseignants et concevoir des programmes de formation. Nous valorisons l'expérience." },
    ] },
  ];
  tx(db, () => {
    demo.forEach((c, i) => {
      const owner = ensureUser(`employer${i + 1}@demo.local`, 'demo-password-123', 'employer', `Demo Recruiter ${i + 1}`);
      let company = db.prepare('SELECT id FROM companies WHERE owner_id = ?').get(owner);
      if (!company) {
        const r = db.prepare("INSERT INTO companies (owner_id, name, country, pledge_signed_at, verified) VALUES (?, ?, ?, datetime('now'), 1)").run(owner, c.company, c.country);
        company = { id: Number(r.lastInsertRowid) };
        c.jobs.forEach((j, k) => {
          db.prepare(`INSERT INTO jobs (company_id, title, description, country, city, work_type, remote, min_experience, salary_min, salary_max, salary_currency, featured_until, expires_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', '+60 days'))`).run(
            company.id, j.title, j.d, c.country, j.city, j.work_type, j.remote ? 1 : 0, j.min, j.smin ?? null, j.smax ?? null, j.cur || '',
            i < 2 && k === 0 ? new Date(Date.now() + 30 * 864e5).toISOString().replace('T', ' ').slice(0, 19) : null);
        });
      }
    });
    const seeker = ensureUser('seeker@demo.local', 'demo-password-123', 'seeker', 'Demo Job Seeker');
    db.prepare(`INSERT OR IGNORE INTO seeker_profiles (user_id, headline, country, city, years_experience, skills, languages, work_types)
      VALUES (?, 'Operations director, 25 years in logistics', 'KE', 'Nairobi', 25, 'Operations, Logistics, Team leadership, Budgeting', 'English, Swahili', 'full_time,consulting')`).run(seeker);
  });
  console.log('Demo data added. Demo logins: employer1@demo.local / seeker@demo.local, password demo-password-123');
}
