'use strict';
/**
 * Free job feeds. Each source returns normalized jobs:
 * { external_id, title, description, company, url, country, city, remote, work_type, created_at, salary_min, salary_max, salary_currency }
 *
 * IMPORTANT before going live:
 *  - Read and follow each provider's current API terms (attribution, rate limits,
 *    whether re-publishing is allowed). They change. These connectors were written
 *    from the providers' public documentation and could not be tested live from the
 *    build environment, so field names should be checked against a real response.
 *  - Never scrape sites whose terms forbid it (e.g. LinkedIn, Indeed, Bayt).
 */
const { COUNTRIES, countryName } = require('../i18n');

// Map free-text locations ("Kenya", "Cairo, Egypt", "EMEA") to ISO codes in our region.
const NAME_TO_CODE = new Map();
for (const code of COUNTRIES) NAME_TO_CODE.set(countryName(code, 'en').toLowerCase(), code);
NAME_TO_CODE.set('uae', 'AE'); NAME_TO_CODE.set('ksa', 'SA'); NAME_TO_CODE.set("cote d'ivoire", 'CI'); NAME_TO_CODE.set('ivory coast', 'CI');

function locateCountry(text) {
  const s = String(text || '').toLowerCase();
  for (const [name, code] of NAME_TO_CODE) if (s.includes(name)) return code;
  return null;
}

/** Remote roles are relevant to our region only if the location allows it. */
function remoteEligible(text) {
  const s = String(text || '').toLowerCase();
  if (!s || /worldwide|anywhere|global|emea|africa|middle east|mena|gcc/.test(s)) return true;
  return locateCountry(s) !== null;
}

function workType(v) {
  const s = String(Array.isArray(v) ? v.join(' ') : v || '').toLowerCase();
  if (s.includes('part')) return 'part_time';
  if (s.includes('contract') || s.includes('freelance')) return 'contract';
  return 'full_time';
}

async function getJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'JobAggregator/0.1', Accept: 'application/json' }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).host}`);
  return res.json();
}

const sources = {
  // https://remotive.com/api/remote-jobs  (attribution and link-back to Remotive required)
  remotive: {
    label: 'Remotive',
    async fetch() {
      const data = await getJson('https://remotive.com/api/remote-jobs?limit=300');
      return (data.jobs || [])
        .filter((j) => remoteEligible(j.candidate_required_location))
        .map((j) => ({
          external_id: String(j.id), title: j.title, description: j.description, company: j.company_name, url: j.url,
          country: locateCountry(j.candidate_required_location) || 'WW', city: '', remote: 1,
          work_type: workType(j.job_type), created_at: j.publication_date,
        }));
    },
  },
  // https://jobicy.com/jobs-rss-feed  (JSON API; attribution required)
  jobicy: {
    label: 'Jobicy',
    async fetch() {
      const out = [];
      for (const geo of ['emea', 'anywhere']) {
        const data = await getJson(`https://jobicy.com/api/v2/remote-jobs?count=100&geo=${geo}`);
        for (const j of data.jobs || []) {
          out.push({
            external_id: String(j.id), title: j.jobTitle, description: j.jobDescription || j.jobExcerpt || '', company: j.companyName,
            url: j.url, country: locateCountry(j.jobGeo) || 'WW', city: '', remote: 1, work_type: workType(j.jobType),
            created_at: j.pubDate, salary_min: j.annualSalaryMin || null, salary_max: j.annualSalaryMax || null, salary_currency: j.salaryCurrency || '',
          });
        }
      }
      return out;
    },
  },
  // https://developer.adzuna.com  (free developer key; covers South Africa among others)
  adzuna: {
    label: 'Adzuna',
    enabled: () => Boolean(process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY),
    async fetch() {
      const out = [];
      const { ADZUNA_APP_ID: id, ADZUNA_APP_KEY: key } = process.env;
      for (let page = 1; page <= 3; page++) {
        const data = await getJson(`https://api.adzuna.com/v1/api/jobs/za/search/${page}?app_id=${encodeURIComponent(id)}&app_key=${encodeURIComponent(key)}&results_per_page=50&content-type=application/json`);
        for (const j of data.results || []) {
          out.push({
            external_id: String(j.id), title: j.title, description: j.description, company: j.company?.display_name || '',
            url: j.redirect_url, country: 'ZA', city: j.location?.area?.[2] || j.location?.display_name || '', remote: 0,
            work_type: workType(j.contract_time), created_at: j.created,
            salary_min: j.salary_min ? Math.round(j.salary_min) : null, salary_max: j.salary_max ? Math.round(j.salary_max) : null, salary_currency: j.salary_min ? 'ZAR' : '',
          });
        }
      }
      return out;
    },
  },
};

module.exports = { sources, locateCountry, remoteEligible, workType };
