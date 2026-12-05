'use strict';
/**
 * Newspaper / PDF / photo / pasted ads → published jobs, with no manual step:
 *   read (PDF text or OCR) → split into ads → extract fields → age filter + scam filter
 *   → de-duplicate → publish (expires after 30 days).
 * Only facts are republished (job title, employer, place, how to apply) with the source named;
 * scans and page images are never stored or shown, to stay clear of the newspaper's copyright.
 */
const { readFile } = require('./ocr');
const { adsFromPages, extractAd } = require('./extract');
const { importJobs } = require('../ingest/index');
const config = require('../config');

/** pages: [{text}|{blocks}] → stats. `source` groups ads (e.g. "Al-Ahram"); `sourceRef` is shown as attribution. */
function publishPages(db, pages, { source = 'Print ads', sourceRef = '' } = {}) {
  const ads = adsFromPages(pages);
  const items = [];
  let notAds = 0;
  let noContact = 0;
  for (const text of ads) {
    const ad = extractAd(text);
    if (!ad) { notAds++; continue; }
    if (!ad.hasContact) { noContact++; continue; }
    items.push({ ...ad, url: ad.contact.urls[0] || null, source_ref: sourceRef });
  }
  const stats = importJobs(db, source, items, { complete: false, sourceRef, defaultCountry: config.market[0] || 'WW' });
  return { found: ads.length, notAds, noContact, ...stats };
}

async function publishFile(db, buffer, opts) {
  return publishPages(db, await readFile(buffer), opts);
}

function publishText(db, text, opts) {
  return publishPages(db, [{ text: String(text || '') }], opts);
}

module.exports = { publishPages, publishFile, publishText };
