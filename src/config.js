'use strict';
// Central configuration. The brand name lives here so it can be changed in one place
// once the final name has been cleared for trademark and domain availability.
const path = require('node:path');
const crypto = require('node:crypto');

const isProd = process.env.NODE_ENV === 'production';

if (isProd && !process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET must be set in production.');
}

module.exports = {
  brand: {
    name: process.env.BRAND_NAME || 'EverAble',
    tagline: {
      en: 'No age limit. Just ability.',
      ar: 'لا حدّ للعمر. المهم القدرة.',
      fr: "Pas de limite d'âge. Seulement le talent.",
    },
    supportEmail: process.env.SUPPORT_EMAIL || 'support@example.com',
  },
  port: Number(process.env.PORT) || 3000,
  // RENDER_EXTERNAL_URL is set automatically by Render (https://<name>.onrender.com).
  baseUrl: process.env.BASE_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:3000',
  // Demo mode: loads fictional data at startup and shows a warning banner. For public previews
  // on hosting where the database is not persistent. Never use with real users.
  demoMode: process.env.DEMO_MODE === '1',
  isProd,
  dbPath: process.env.DB_PATH || path.join(__dirname, '..', 'data', 'app.db'),
  // In development a random secret is fine (sessions reset on restart).
  sessionSecret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  sessionDays: 30,
  pageSize: 20,
  languages: ['en', 'ar', 'fr'],
  rtlLanguages: ['ar'],
};
