'use strict';
/**
 * Job aggregator sources (partner and public APIs).
 *
 * Normalized job shape returned by every fetch():
 * { external_id, title, description, company, url, country, city, remote, work_type, created_at, salary_min, salary_max, salary_currency }
 *
 * LEGAL: a source is used only if the operator lists it in INGEST_SOURCES (comma-separated keys)
 * after reading its current terms. Terms change; "terms" below records what was found when this
 * was written, not legal advice. Never add scrapers for sites that forbid them
 * (LinkedIn, Indeed, Bayt, NaukriGulf, GulfTalent, Tanqeeb and others have no open feed).
 *
 * None of these endpoints could be reached from the build sandbox, so field names follow the
 * providers' documentation and are tested against sample responses only. Check the admin import
 * log after the first real run.
 */
const { ALL_COUNTRIES, countryName } = require('../i18n');
const config = require('../config');

const NAME_TO_CODE = new Map();
for (const lang of ['en', 'fr', 'ar']) for (const code of ALL_COUNTRIES) NAME_TO_CODE.set(countryName(code, lang).toLowerCase(), code);
for (const [k, v] of Object.entries({
  uae: 'AE', ksa: 'SA', "cote d'ivoire": 'CI', 'ivory coast': 'CI', dubai: 'AE', 'abu dhabi': 'AE', sharjah: 'AE', riyadh: 'SA', jeddah: 'SA', dammam: 'SA',
  doha: 'QA', cairo: 'EG', alexandria: 'EG', giza: 'EG', lagos: 'NG', abuja: 'NG', nairobi: 'KE', mombasa: 'KE', johannesburg: 'ZA', 'cape town': 'ZA', durban: 'ZA',
  casablanca: 'MA', rabat: 'MA', marrakech: 'MA', tangier: 'MA', accra: 'GH', kigali: 'RW', 'addis ababa': 'ET', amman: 'JO', muscat: 'OM', manama: 'BH',
  'kuwait city': 'KW', tunis: 'TN', sfax: 'TN', algiers: 'DZ', alger: 'DZ', oran: 'DZ', dakar: 'SN', abidjan: 'CI', 'dar es salaam': 'TZ', kampala: 'UG',
  khartoum: 'SD', baghdad: 'IQ', erbil: 'IQ', beirut: 'LB', beyrouth: 'LB', 'le caire': 'EG', douala: 'CM', yaoundé: 'CM', kinshasa: 'CD', lusaka: 'ZM', harare: 'ZW',
  maputo: 'MZ', luanda: 'AO', tripoli: 'LY', benghazi: 'LY', 'sana\'a': 'YE', aden: 'YE', nouakchott: 'MR', bamako: 'ML', niamey: 'NE', ouagadougou: 'BF', lomé: 'TG', cotonou: 'BJ',
  giza: 'EG', 'new cairo': 'EG', '6th of october': 'EG', 'sheikh zayed': 'EG', 'new capital': 'EG', 'port said': 'EG', suez: 'EG', ismailia: 'EG', mansoura: 'EG', tanta: 'EG', zagazig: 'EG', 'mahalla': 'EG', damietta: 'EG', 'kafr el sheikh': 'EG', 'beni suef': 'EG', fayoum: 'EG', minya: 'EG', assiut: 'EG', sohag: 'EG', qena: 'EG', luxor: 'EG', aswan: 'EG', hurghada: 'EG', 'sharm el sheikh': 'EG', 'marsa matrouh': 'EG', 'sadat city': 'EG', '10th of ramadan': 'EG', 'obour': 'EG', maadi: 'EG', heliopolis: 'EG', 'nasr city': 'EG',
  'السادس من أكتوبر': 'EG', '6 أكتوبر': 'EG', 'الشيخ زايد': 'EG', 'القاهرة الجديدة': 'EG', 'التجمع الخامس': 'EG', 'العاصمة الإدارية': 'EG', 'بورسعيد': 'EG', 'السويس': 'EG', 'الإسماعيلية': 'EG', 'المنصورة': 'EG', 'طنطا': 'EG', 'الزقازيق': 'EG', 'المحلة': 'EG', 'دمياط': 'EG', 'كفر الشيخ': 'EG', 'بني سويف': 'EG', 'الفيوم': 'EG', 'المنيا': 'EG', 'أسيوط': 'EG', 'سوهاج': 'EG', 'قنا': 'EG', 'الأقصر': 'EG', 'أسوان': 'EG', 'الغردقة': 'EG', 'شرم الشيخ': 'EG', 'مرسى مطروح': 'EG', 'العاشر من رمضان': 'EG', 'مدينة نصر': 'EG', 'المعادي': 'EG', 'مصر الجديدة': 'EG', 'المنوفية': 'EG', 'الشرقية': 'EG', 'الدقهلية': 'EG', 'الغربية': 'EG', 'البحيرة': 'EG', 'القليوبية': 'EG',
  'الرياض': 'SA', 'جدة': 'SA', 'الدمام': 'SA', 'مكة': 'SA', 'المدينة المنورة': 'SA', 'الخبر': 'SA', 'القاهرة': 'EG', 'الإسكندرية': 'EG', 'الاسكندرية': 'EG', 'الجيزة': 'EG',
  'دبي': 'AE', 'أبوظبي': 'AE', 'أبو ظبي': 'AE', 'الشارقة': 'AE', 'الدوحة': 'QA', 'المنامة': 'BH', 'مسقط': 'OM', 'بيروت': 'LB', 'الدار البيضاء': 'MA', 'الرباط': 'MA',
  'مراكش': 'MA', 'الخرطوم': 'SD', 'بغداد': 'IQ', 'أربيل': 'IQ', 'طرابلس': 'LY', 'بنغازي': 'LY', 'صنعاء': 'YE', 'عدن': 'YE', 'نواكشوط': 'MR', 'الكويت': 'KW',
})) NAME_TO_CODE.set(k, v);
// Whole-word matching ("Oman" must not match inside "woman", "Mali" inside "Somali"); longest names first.
const NAME_PATTERNS = [...NAME_TO_CODE].filter(([k]) => k.length > 2).sort((a, b) => b[0].length - a[0].length)
  .map(([name, code]) => [new RegExp(`(?<![\\p{L}\\p{M}])(?:[وبل]|ال)?${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{M}])`, 'u'), code]);

const COUNTRY_NAMES = new Set();
for (const lang of ['en', 'fr', 'ar']) for (const code of ALL_COUNTRIES) COUNTRY_NAMES.add(countryName(code, lang).toLowerCase());

/** The first city (not country) named in the text, as written there; '' if none. */
function locateCity(text) {
  const s = String(text || '');
  const low = s.toLowerCase();
  for (const [re, code] of NAME_PATTERNS) {
    const m = low.match(re);
    if (!m) continue;
    const name = m[0].replace(/^(?:[وبل]|ال)(?=ال)|^[وبل](?=\p{L}{3,})/u, '');
    const plain = name.replace(/^(?:[وبل])/, '');
    if (COUNTRY_NAMES.has(name) || COUNTRY_NAMES.has(plain) || ['uae', 'ksa'].includes(name)) continue;
    const original = s.slice(m.index, m.index + m[0].length);
    const known = NAME_TO_CODE.has(original.toLowerCase()) ? original : original.slice(original.length - [...NAME_TO_CODE.keys()].find((k) => original.toLowerCase().endsWith(k) && NAME_TO_CODE.get(k) === code).length);
    return known.replace(/(^|\s)(\p{Ll})/gu, (x, a, b) => a + b.toUpperCase());
  }
  return '';
}

function locateCountry(text) {
  const s = String(text || '').toLowerCase();
  if (!s) return null;
  for (const [re, code] of NAME_PATTERNS) if (re.test(s)) return code;
  return null;
}

/** Is a remote role open to people in our region? */
function remoteEligible(text) {
  const s = String(text || '').toLowerCase();
  if (!s || /worldwide|anywhere|global|emea|africa|middle east|mena|gcc/.test(s)) return true;
  return locateCountry(s) !== null;
}

function workType(v) {
  const s = String(Array.isArray(v) ? v.join(' ') : v || '').toLowerCase();
  if (s.includes('part')) return 'part_time';
  if (s.includes('contract') || s.includes('freelance') || s.includes('temporary')) return 'contract';
  if (s.includes('consult')) return 'consulting';
  if (s.includes('volunteer')) return 'volunteer';
  return 'full_time';
}

async function http(url, { method = 'GET', body, headers = {}, timeout = 30000 } = {}) {
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        method, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(timeout),
        headers: { 'User-Agent': 'JobAggregator/1.0', Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
      });
      if (res.status === 429 || res.status >= 500) throw Object.assign(new Error(`HTTP ${res.status} from ${new URL(url).host}`), { retry: true });
      if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).host}`);
      return (headers.Accept || '').includes('xml') ? res.text() : res.json();
    } catch (e) {
      lastErr = e;
      if (!e.retry && e.name !== 'TimeoutError') break;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
    }
  }
  throw lastErr;
}

const sources = {
  jooble: {
    label: 'Jooble',
    coverage: 'Aggregator covering many countries, including Africa and the Middle East',
    access: 'Free partner API key (jooble.org/api/about). Usage limits unconfirmed',
    terms: 'Partner programme intended for publishers. Check the agreement you accept when you get the key',
    enabled: () => Boolean(process.env.JOOBLE_API_KEY),
    async fetch() {
      // JOOBLE_QUERIES: "keywords@location;keywords@location". Default: all jobs in key markets.
      const queries = (process.env.JOOBLE_QUERIES || (config.market.join() === 'EG' ? '@Cairo;@Giza;@Alexandria;@Egypt' : '@Egypt;@Nigeria;@Kenya;@South Africa;@Morocco;@United Arab Emirates;@Saudi Arabia;@Qatar;@Jordan;@Ghana'))
        .split(';').map((q) => q.split('@')).filter((q) => q.length === 2);
      const out = [];
      for (const [keywords, location] of queries) {
        const data = await http(`https://jooble.org/api/${encodeURIComponent(process.env.JOOBLE_API_KEY)}`, { method: 'POST', body: { keywords: keywords.trim(), location: location.trim() } });
        for (const j of data.jobs || []) {
          out.push({
            external_id: String(j.id), title: j.title, description: j.snippet, company: j.company, url: j.link,
            country: locateCountry(j.location) || locateCountry(location) || 'WW', city: String(j.location || '').split(',')[0],
            remote: /remote/i.test(`${j.location} ${j.type}`) ? 1 : 0, work_type: workType(j.type), created_at: j.updated,
          });
        }
      }
      return out;
    },
  },
  adzuna: {
    label: 'Adzuna',
    coverage: 'South Africa in our region; also UK, Canada, US and others for later expansion',
    access: 'Free developer key (developer.adzuna.com)',
    terms: 'Developer terms require attribution. Check redistribution rules',
    enabled: () => Boolean(process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY),
    async fetch() {
      const out = [];
      const { ADZUNA_APP_ID: id, ADZUNA_APP_KEY: key } = process.env;
      for (let page = 1; page <= 3; page++) {
        const data = await http(`https://api.adzuna.com/v1/api/jobs/za/search/${page}?app_id=${encodeURIComponent(id)}&app_key=${encodeURIComponent(key)}&results_per_page=50&content-type=application/json`);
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
  remotive: {
    label: 'Remotive',
    coverage: 'Remote jobs worldwide (filtered to roles open to our region)',
    access: 'Public API, no key',
    terms: 'Requires a link back to Remotive. Its API page has asked that jobs not be re-submitted to other job boards: read before enabling',
    enabled: () => true,
    async fetch() {
      const data = await http('https://remotive.com/api/remote-jobs?limit=300');
      return (data.jobs || []).filter((j) => remoteEligible(j.candidate_required_location)).map((j) => ({
        external_id: String(j.id), title: j.title, description: j.description, company: j.company_name, url: j.url,
        country: locateCountry(j.candidate_required_location) || 'WW', city: '', remote: 1, work_type: workType(j.job_type), created_at: j.publication_date,
      }));
    },
  },
  jobicy: {
    label: 'Jobicy',
    coverage: 'Remote jobs, filterable to EMEA',
    access: 'Public API, no key',
    terms: 'Attribution required. Check redistribution rules before enabling',
    enabled: () => true,
    async fetch() {
      const out = [];
      for (const geo of ['emea', 'anywhere']) {
        const data = await http(`https://jobicy.com/api/v2/remote-jobs?count=100&geo=${geo}`);
        for (const j of data.jobs || []) {
          out.push({
            external_id: String(j.id), title: j.jobTitle, description: j.jobDescription || j.jobExcerpt || '', company: j.companyName, url: j.url,
            country: locateCountry(j.jobGeo) || 'WW', city: '', remote: 1, work_type: workType(j.jobType), created_at: j.pubDate,
            salary_min: j.annualSalaryMin || null, salary_max: j.annualSalaryMax || null, salary_currency: j.salaryCurrency || '',
          });
        }
      }
      return out;
    },
  },
};

/** Sources the operator switched on (INGEST_SOURCES=jooble,adzuna,...) and that are configured. */
function activeSources() {
  const wanted = String(process.env.INGEST_SOURCES || '').split(',').map((s) => s.trim()).filter(Boolean);
  return Object.entries(sources).filter(([key, s]) => wanted.includes(key) && s.enabled());
}

module.exports = { locateCity, sources, activeSources, locateCountry, remoteEligible, workType, http };
