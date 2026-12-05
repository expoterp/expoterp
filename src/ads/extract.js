'use strict';
/**
 * Turns raw text (OCR output, a PDF's text layer, a pasted classifieds column) into individual job ads
 * and pulls out the fields a seeker needs: title, employer, place, and how to apply.
 * Rule-based and free: no AI service. It will make mistakes on unusual layouts.
 */
const crypto = require('node:crypto');
const { locateCountry, locateCity, workType } = require('../ingest/sources');

const DIGITS = { '٠': 0, '١': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5, '٦': 6, '٧': 7, '٨': 8, '٩': 9, '۰': 0, '۱': 1, '۲': 2, '۳': 3, '۴': 4, '۵': 5, '۶': 6, '۷': 7, '۸': 8, '۹': 9 };
const westernDigits = (s) => String(s).replace(/[٠-٩۰-۹]/g, (d) => DIGITS[d]);

// Words that start an ad or mark a heading, in EN / FR / AR.
const LEAD = /^\s*(?:urgent(?:ly)?\s*[:!-]?\s*)?(?:vacanc(?:y|ies)|job\s+(?:opening|vacancy|offer)s?|positions?\s+(?:available|vacant)|career\s+opportunit(?:y|ies)|now\s+hiring|we\s*(?:'re|\s+are)\s+hiring|hiring|wanted|required|offre\s+d['’]emploi|avis\s+de\s+recrutement|on\s+recrute|recrute(?:ment)?|nous\s+recrutons|poste\s+[àa]\s+pourvoir|مطلوب(?:ون)?(?:\s+للعمل)?|وظ(?:يفة|ائف)\s+شاغرة|فرص(?:ة)?\s+عمل|إعلان\s+(?:توظيف|وظيفة)|اعلان\s+(?:توظيف|وظيفة)|تعلن\s+شركة)\s*[:\-–—!]?\s*/i;
const TRAIL = /\s*[-–—]?\s*\b(?:wanted|needed|required|urgently)\b\s*[!.]?\s*$/i;
const JOBBY = /vacanc|wanted|hiring|recruit|apply|send\s+(?:your\s+)?(?:cv|resume)|\bcv\b|résumé|resume|\bjob\b|position|career|experience|qualif|salary|مطلوب|وظ(?:يف|ائف)|توظيف|السيرة\s+الذاتية|خبرة|للتواصل|للتقديم|الراتب|recrute|recrutement|candidature|emploi|poste|expérience/i;
const CONTACT_END = /(?:@[\w-]+\.[a-z]{2,}|\d{3}[\s-]?\d{3,4}[\s-]?\d{3,4}|https?:\/\/\S+|www\.\S+)[^\n]{0,40}\n*$/i;
// Newspaper section labels, not ads (dropped).
const SECTION = /^(?:classifieds?|vacancies|situations\s+vacant|appointments|jobs?|careers?|recruitment|وظائف(?:\s+خالية)?|إعلانات(?:\s+مبوبة)?|اعلانات(?:\s+مبوبة)?|offres\s+d['’]emploi|emplois?)(?:\s*[—–\-|:]\s*(?:classifieds?|vacancies|jobs|وظائف(?:\s+خالية)?|emplois?))?\s*$/i;
const SEPARATOR = /^\s*(?:[-=*_~•·.]\s*){3,}$/;

/** True when a line looks like an ad heading. */
function isHeading(line) {
  const l = line.trim();
  if (!l || l.length > 80) return false;
  if (LEAD.test(l) || TRAIL.test(l)) return true;
  const letters = l.replace(/[^A-Za-zÀ-ÿ]/g, '');
  return letters.length >= 6 && letters === letters.toUpperCase() && !/[.:,;]$/.test(l);
}

/**
 * Split free text into ads. Explicit separators (----, ****) always split; otherwise a new ad
 * starts at a heading line that follows a finished paragraph.
 */
function splitText(text) {
  const lines = westernDigits(String(text || '')).replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').split('\n');
  const ads = [];
  let cur = [];
  let gap = true; // previous line was blank (or start)
  const flush = () => { const t = cur.join('\n').trim(); if (t) ads.push(t); cur = []; };
  for (const raw of lines) {
    const line = raw.trim();
    if (SEPARATOR.test(line)) { flush(); gap = true; continue; }
    if (SECTION.test(line)) { gap = true; continue; }
    if (!line) { if (cur.length) cur.push(''); gap = true; continue; }
    const body = cur.some((l) => l && !isHeading(l));
    // An ad usually ends with its contact details: after a blank line following them, a new block starts.
    const ended = gap && CONTACT_END.test(cur.join('\n'));
    if (body && (LEAD.test(line) || (gap && isHeading(line)) || ended)) flush();
    cur.push(line);
    gap = false;
  }
  flush();
  return ads;
}

/**
 * Group OCR blocks into ads. Tesseract usually returns an ad's heading and its body as separate
 * blocks in the same column; a short block is joined to the block right below it.
 */
function groupBlocks(blocks) {
  const out = [];
  for (let i = 0; i < blocks.length; i++) {
    let text = blocks[i].text;
    const box = blocks[i].bbox;
    const lines = text.split('\n').filter((l) => l.trim());
    const next = blocks[i + 1];
    if (next && lines.length <= 2 && text.length <= 90 && box && next.bbox) {
      const overlap = Math.min(box.x1, next.bbox.x1) - Math.max(box.x0, next.bbox.x0);
      const gapY = next.bbox.y0 - box.y1;
      if (overlap > 0.3 * Math.min(box.x1 - box.x0, next.bbox.x1 - next.bbox.x0) && gapY >= -5 && gapY < 120) {
        text = `${text}\n${next.text}`;
        i++;
      }
    }
    // A single block can still hold several ads (e.g. a plain column of text).
    out.push(...splitText(text));
  }
  return out;
}

/** Pages from ocr.readFile → individual ad texts. */
function adsFromPages(pages) {
  return pages.flatMap((p) => (p.blocks ? groupBlocks(p.blocks) : splitText(p.text)));
}

const cleanLine = (s) => s.replace(/\s+/g, ' ').replace(/^[\s:–—\-•*]+|[\s:–—\-•*,;]+$/g, '').trim();
const titleCase = (s) => (/[a-z]/.test(s) ? s : s.toLowerCase().replace(/(^|[\s/(-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()));

function findTitle(lines, text) {
  for (const line of lines.slice(0, 3)) {
    let t = line;
    for (let k = 0; k < 3; k++) t = t.replace(LEAD, '').replace(TRAIL, '');
    t = cleanLine(t);
    if (t.length >= 3 && t.length <= 90 && !/@|https?:/.test(t)) return titleCase(t);
  }
  const m = text.match(/(?:seeks?|seeking|requires?|looking\s+for|hiring|recrute|recherche|تطلب|تبحث\s+عن)\s+(?:an?\s+|un\s+|une\s+|des\s+)?(?:experienced\s+|qualified\s+|expérimentés?\s+)?([^\n.,;]{3,60}?)(?=\s+(?:for|to|in|with|at|pour|à|au|ب|في|ل|خبرة|لديه)\b|[.,;\n]|$)/iu);
  if (m) return titleCase(cleanLine(m[1]));
  return titleCase(cleanLine(lines[0] || '').slice(0, 80));
}

function findCompany(text) {
  const label = text.match(/(?:^|\n)\s*(?:company|employer|organi[sz]ation|société|entreprise|employeur|الشركة|اسم\s+الشركة|الجهة)\s*[:\-]\s*([^\n]{2,80})/i);
  if (label) return cleanLine(label[1]);
  const en = text.match(/(?:^|[\n.]\s*)((?:[A-Z][\w&.'’-]*|of|and|&)(?:\s+(?:[A-Z][\w&.'’-]*|of|and|&)){0,6})\s+(?:seeks|is\s+seeking|is\s+hiring|requires|invites|is\s+looking|wishes\s+to\s+recruit)/);
  if (en && !/^(?:A|An|The|We|Our|Leading)$/.test(en[1])) return cleanLine(en[1].replace(/^(?:The|A|An)\s+/, ''));
  const fr = text.match(/((?:Entreprise|Société|Groupe|Cabinet|Banque|Hôtel|Clinique)\s+[^\n,.]{2,50}?)\s+(?:à\s+[^\n,.]{2,30}?\s+)?(?:recrute|recherche)/i);
  if (fr) return cleanLine(fr[1]);
  const ar = text.match(/((?:شركة|مؤسسة|مجموعة|مستشفى|بنك|مصنع|مكتب|فندق)\s+[^\n،.]{2,40}?)\s+(?:تطلب|تعلن|ترغب|بحاجة)/);
  if (ar) return cleanLine(ar[1].replace(/\s+(?:كبرى|رائدة)?\s*(?:ب|في\s+)\S+$/, ''));
  return '';
}

function contacts(text) {
  const t = westernDigits(text);
  const emails = [...new Set((t.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g) || []).map((e) => e.toLowerCase()))].slice(0, 3);
  const urls = [...new Set((t.match(/\b(?:https?:\/\/|www\.)[^\s<>"')]+/gi) || []).map((u) => u.replace(/[.,;]+$/, '')).map((u) => (u.startsWith('http') ? u : `https://${u}`)))]
    .filter((u) => { try { return ['http:', 'https:'].includes(new URL(u).protocol); } catch { return false; } }).slice(0, 3);
  const phones = [...new Set((t.match(/(?<![\w@])(?:\+|00)?\d[\d\s().\/-]{6,18}\d(?![\w@])/g) || [])
    .map((p) => p.replace(/\s+/g, ' ').trim()).filter((p) => p.replace(/\D/g, '').length >= 8 && p.replace(/\D/g, '').length <= 15 && !/^(19|20)\d\d\b/.test(p)))].slice(0, 3);
  return { emails, phones, urls };
}

/** Pull the fields out of one ad. Returns null when the text is not a job ad. */
function extractAd(text) {
  const t = String(text || '').trim();
  if (t.length < 40 || !JOBBY.test(t)) return null;
  const lines = t.split('\n').map((l) => l.trim()).filter(Boolean);
  const c = contacts(t);
  const country = locateCountry(t);
  const cityMatch = t.match(/\b(?:in|at|à|au)\s+([A-Z][\p{L}'-]+(?:\s+[A-Z][\p{L}'-]+)?)/u);
  const description = t.replace(/(\p{L})-\n(\p{L})/gu, '$1$2').replace(/([^\n])\n(?!\n)/g, '$1 ').replace(/\n{3,}/g, '\n\n');
  return {
    title: findTitle(lines, t),
    company: findCompany(t),
    country: country || 'WW',
    city: locateCity(t) || (cityMatch && locateCountry(cityMatch[1]) ? cityMatch[1] : ''),
    remote: /\bremote\b|à\s+distance|عن\s+بعد/i.test(t) ? 1 : 0,
    work_type: workType(/part[\s-]?time|temps\s+partiel|دوام\s+جزئي/i.test(t) ? 'part' : /contract|contrat|CDD|عقد/i.test(t) ? 'contract' : ''),
    description,
    contact: c,
    hasContact: c.emails.length + c.phones.length + c.urls.length > 0,
    external_id: crypto.createHash('sha1').update(description.toLowerCase().replace(/\s+/g, ' ')).digest('hex').slice(0, 20),
  };
}

module.exports = { splitText, groupBlocks, adsFromPages, extractAd, contacts, isHeading, westernDigits };
