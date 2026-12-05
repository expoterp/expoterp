'use strict';
/**
 * Employer-connected sources: an employer on Lessa Shaghal tells us where their jobs already live,
 * and we import them automatically, so they never retype a job. Jobs are linked to the
 * employer's company (pledge badge shown) and still pass the age filter.
 *
 *   greenhouse  https://boards-api.greenhouse.io/v1/boards/{board}/jobs?content=true  (official, public, no key)
 *   lever       https://api.lever.co/v0/postings/{board}?mode=json                     (public postings API)
 *   ashby       https://api.ashbyhq.com/posting-api/job-board/{board}                  (public job board API)
 *   feed        an XML or JSON feed URL the employer gives us (Indeed-style XML <job> elements, or a JSON array)
 *
 * Only the Greenhouse endpoint was confirmed against its official docs while building; Lever and Ashby
 * follow their public docs as remembered and must be checked on the first live run.
 */
const { http, locateCountry, workType } = require('./sources');

const PROVIDERS = {
  greenhouse: {
    label: 'Greenhouse',
    boardHint: 'The name in your careers URL: boards.greenhouse.io/<name>',
    async fetch(board) {
      const data = await http(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(board)}/jobs?content=true`);
      return (data.jobs || []).map((j) => ({
        external_id: String(j.id), title: j.title, description: j.content, url: j.absolute_url,
        country: locateCountry(j.location?.name), city: String(j.location?.name || '').split(',')[0],
        remote: /remote/i.test(j.location?.name || '') ? 1 : 0, work_type: 'full_time', created_at: j.updated_at || j.first_published,
      }));
    },
  },
  lever: {
    label: 'Lever',
    boardHint: 'The name in your careers URL: jobs.lever.co/<name>',
    async fetch(board) {
      const data = await http(`https://api.lever.co/v0/postings/${encodeURIComponent(board)}?mode=json`);
      return (Array.isArray(data) ? data : []).map((j) => ({
        external_id: String(j.id), title: j.text,
        description: [j.descriptionPlain || j.description || '', ...(j.lists || []).map((l) => `${l.text}\n${l.content}`), j.additionalPlain || ''].join('\n\n'),
        url: j.hostedUrl, country: locateCountry(j.categories?.location) || locateCountry(j.country), city: String(j.categories?.location || '').split(',')[0],
        remote: j.workplaceType === 'remote' || /remote/i.test(j.categories?.location || '') ? 1 : 0,
        work_type: workType(j.categories?.commitment), created_at: j.createdAt ? new Date(j.createdAt).toISOString() : null,
      }));
    },
  },
  ashby: {
    label: 'Ashby',
    boardHint: 'The name in your careers URL: jobs.ashbyhq.com/<name>',
    async fetch(board) {
      const data = await http(`https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(board)}`);
      return (data.jobs || []).filter((j) => j.isListed !== false).map((j) => ({
        external_id: String(j.id || j.jobUrl), title: j.title, description: j.descriptionPlain || j.descriptionHtml || '',
        url: j.jobUrl || j.applyUrl, country: locateCountry(j.location) || locateCountry(j.address?.postalAddress?.addressCountry),
        city: String(j.location || '').split(',')[0], remote: j.isRemote ? 1 : 0, work_type: workType(j.employmentType), created_at: j.publishedAt,
      }));
    },
  },
  feed: {
    label: 'Employer feed',
    boardHint: 'Full https:// URL of your XML or JSON jobs feed',
    async fetch(url) {
      const text = await http(url, { headers: { Accept: 'application/xml, application/json, text/xml' } });
      return parseFeed(typeof text === 'string' ? text : JSON.stringify(text));
    },
  },
};

const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? m[1].replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1').trim() : '';
};

/** Parse an Indeed-style XML feed (<job> elements) or a JSON array/object of jobs. */
function parseFeed(text) {
  const t = String(text).trim();
  if (t.startsWith('[') || t.startsWith('{')) {
    const data = JSON.parse(t);
    const list = Array.isArray(data) ? data : data.jobs || [];
    return list.map((j) => ({
      external_id: String(j.id ?? j.referencenumber ?? j.url), title: j.title, description: j.description, url: j.url,
      country: (j.country && String(j.country).length === 2 ? String(j.country).toUpperCase() : locateCountry(j.country || j.location)),
      city: j.city || '', remote: j.remote ? 1 : 0, work_type: workType(j.jobtype || j.type), created_at: j.date || j.created_at,
      salary_min: j.salary_min ?? null, salary_max: j.salary_max ?? null, salary_currency: j.salary_currency || '',
    }));
  }
  const jobs = t.match(/<job(?:\s[^>]*)?>[\s\S]*?<\/job>/gi) || [];
  return jobs.map((x) => {
    const country = tag(x, 'country');
    return {
      external_id: tag(x, 'referencenumber') || tag(x, 'id') || tag(x, 'url'), title: tag(x, 'title'), description: tag(x, 'description'),
      url: tag(x, 'url'), country: country.length === 2 ? country.toUpperCase() : locateCountry(country || tag(x, 'city')),
      city: tag(x, 'city'), remote: /remote/i.test(tag(x, 'remotetype') + tag(x, 'city')) ? 1 : 0, work_type: workType(tag(x, 'jobtype')), created_at: tag(x, 'date'),
    };
  });
}

/** Validate what an employer typed. Returns a clean board name / URL, or null. */
function cleanBoard(provider, value) {
  const v = String(value || '').trim();
  if (provider === 'feed') {
    try {
      const u = new URL(v);
      return u.protocol === 'https:' && !/^(localhost|127\.|10\.|192\.168\.|169\.254\.|\[)/.test(u.hostname) ? u.toString() : null;
    } catch { return null; }
  }
  return PROVIDERS[provider] && /^[A-Za-z0-9][A-Za-z0-9_-]{0,80}$/.test(v) ? v : null;
}

module.exports = { PROVIDERS, parseFeed, cleanBoard };
