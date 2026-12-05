'use strict';
/**
 * Daily watch list: e-paper PDFs, classified pages, image links or job feeds the owner is allowed
 * to use. Each run downloads them, reads every ad and publishes new ones automatically.
 *
 * WATCH_URLS="Name|https://example.com/classifieds/{YYYY}-{MM}-{DD}.pdf;Other name|https://..."
 * {YYYY} {MM} {DD} are replaced with today's date (Cairo time), for e-papers with dated links.
 * Only add sources whose terms allow it, or that gave you permission. Do not add sites that forbid
 * automated access (Wuzzuf, Forasna, LinkedIn, Indeed, Bayt and similar): it breaks their terms.
 */
const { publishFile, publishText } = require('./publish');
const { parseFeed } = require('../ingest/employers');
const { importJobs } = require('../ingest/index');
const { stripHtml } = require('../ingest/normalize');

const MAX_BYTES = 40 * 1024 * 1024;

function watchList(env = process.env.WATCH_URLS) {
  return String(env || '').split(/[;\n]/).map((s) => s.trim()).filter(Boolean).map((entry) => {
    const i = entry.indexOf('|');
    const name = i > 0 ? entry.slice(0, i).trim() : '';
    const url = (i > 0 ? entry.slice(i + 1) : entry).trim();
    return { name: name || safeHost(url), url };
  }).filter((w) => /^https:\/\//i.test(w.url));
}
const safeHost = (u) => { try { return new URL(u).hostname; } catch { return 'source'; } };

function datedUrl(url, now = new Date()) {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now).split('-');
  return url.replace(/\{YYYY\}/g, y).replace(/\{MM\}/g, m).replace(/\{DD\}/g, d);
}

async function download(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(60000), headers: { 'User-Agent': 'JobAdsReader/1.0 (+contact via site)' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const len = Number(res.headers.get('content-length') || 0);
  if (len > MAX_BYTES) throw new Error('file too large');
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_BYTES) throw new Error('file too large');
  return { buf, type: String(res.headers.get('content-type') || '') };
}

/** Process one watched source. */
async function processSource(db, { name, url }) {
  const today = datedUrl(url);
  const { buf, type } = await download(today);
  const sourceRef = `${name}, ${new Date().toISOString().slice(0, 10)}`;
  const head = buf.subarray(0, 300).toString('utf8').trim();
  if (/json|xml/.test(type) || head.startsWith('<?xml') || /^[[{]/.test(head)) {
    const items = parseFeed(buf.toString('utf8'));
    if (items.length) return importJobs(db, name, items, { complete: true, sourceRef: name });
  }
  if (/html/.test(type) || /^<!doctype html|^<html/i.test(head)) {
    const text = stripHtml(buf.toString('utf8').replace(/<(script|style|nav|header|footer)[\s\S]*?<\/\1>/gi, ' ').replace(/<\/(p|div|li|h\d|tr|br)\s*>|<br\s*\/?>/gi, '\n'));
    return publishText(db, text, { source: name, sourceRef });
  }
  return publishFile(db, buf, { source: name, sourceRef });
}

module.exports = { watchList, datedUrl, processSource };
