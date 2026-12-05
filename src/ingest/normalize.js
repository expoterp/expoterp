'use strict';
// Shared clean-up helpers for every source.

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', ndash: '–', mdash: '—', hellip: '…', bull: '•' };

function decodeEntities(s) {
  return String(s || '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => NAMED[n.toLowerCase()] ?? m);
}

/** HTML (possibly entity-escaped, as Greenhouse sends it) to readable plain text. */
function stripHtml(s) {
  let t = String(s || '');
  if (/&lt;\w/.test(t)) t = decodeEntities(t); // escaped HTML: decode once first
  return decodeEntities(t
    .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '')
    .replace(/<\s*(br|\/p|\/div|\/li|\/h\d|\/tr)\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<[^>]+>/g, ''))
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const COMPANY_SUFFIX = /\b(ltd|limited|llc|inc|plc|co|corp|corporation|company|group|sarl|sa|gmbh|pty|fze|fzco|wll)\b\.?/g;

/** Same job posted on several sites -> same fingerprint (title + company + country). */
function fingerprint({ title, company, country }) {
  const norm = (x) => String(x || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim();
  const co = norm(company).replace(COMPANY_SUFFIX, '').replace(/\s+/g, ' ').trim();
  return `${norm(title)}|${co}|${String(country || '').toUpperCase()}`;
}

module.exports = { decodeEntities, stripHtml, fingerprint };
