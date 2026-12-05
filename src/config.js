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
    name: process.env.BRAND_NAME || 'Lessa Shaghal',
    // Shown in the header for each language. "لسه شغّال" is Egyptian Arabic for "still working / still going strong".
    localName: { ar: process.env.BRAND_NAME_AR || 'لسه شغّال', en: process.env.BRAND_NAME || 'Lessa Shaghal', fr: process.env.BRAND_NAME || 'Lessa Shaghal' },
    tagline: {
      en: 'Experience has no age limit.',
      ar: 'الخبرة ملهاش سن.',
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
  // MARKET: comma-separated ISO country codes the site serves. Default: Egypt only.
  // Set MARKET=ALL to serve every country in i18n.js (Africa + Middle East).
  market: (process.env.MARKET || 'EG').toUpperCase() === 'ALL' ? [] : (process.env.MARKET || 'EG').toUpperCase().split(',').map((s) => s.trim()).filter(Boolean),
  languages: (process.env.MARKET || 'EG').toUpperCase() === 'EG' ? ['ar', 'en'] : ['en', 'ar', 'fr'],
  defaultLang: (process.env.MARKET || 'EG').toUpperCase() === 'EG' ? 'ar' : 'en',
  defaultCurrency: (process.env.MARKET || 'EG').toUpperCase() === 'EG' ? 'EGP' : '',
  // Automatic publishing, no manual review: what the robots may do on their own.
  autoIngestHours: Number(process.env.AUTO_INGEST_HOURS ?? (process.env.NODE_ENV === 'test' ? 0 : 6)),
  autoTrustEmployers: process.env.AUTO_TRUST_EMPLOYERS === '1',
  // SIGNUPS=off: a pure job-ads board. No public accounts, so no personal data is collected from
  // visitors; people apply directly by phone, email or link. Only the owner signs in (/login).
  signups: process.env.SIGNUPS !== 'off',
  reportHideThreshold: Number(process.env.REPORT_HIDE_THRESHOLD) || 3,
  rtlLanguages: ['ar'],
};
