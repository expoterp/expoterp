'use strict';
/**
 * Age-restriction detector (English, French, Arabic).
 *
 * This is the core of the product promise: listings that impose an upper age
 * limit or an age range are rejected (employer posts) or excluded (imported jobs).
 *
 * It is a heuristic, not a guarantee. It will miss creative phrasings and can
 * occasionally flag innocent text. Users can report listings that slip through,
 * and every report goes to the admin moderation queue.
 *
 * A minimum legal working age on its own ("18+", "at least 21") is NOT flagged:
 * that is a legal requirement, not age discrimination against older workers.
 */

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

function normalize(text) {
  return String(text || '')
    .replace(/<[^>]+>/g, ' ') // strip HTML tags from imported descriptions
    .replace(/&nbsp;/g, ' ')
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[ً-ْـ]/g, '') // Arabic diacritics and tatweel
    .replace(/\s+/g, ' ');
}

const N = '(?:1[6-9]|[2-7]\\d)'; // plausible adult age: 16-79
const NOT_EXPERIENCE = "(?!\\s*(?:\\+\\s*)?(?:years?|yrs?|ans|سنوات|سنة|عام|اعوام|أعوام)?\\s*(?:of\\s+)?(?:experience|exp\\b|d['’]exp|خبرة))";

// Hard rules: an upper bound or a range tied to age.
const HARD_RULES = [
  // --- English ---
  { lang: 'en', re: new RegExp(`\\bage[sd]?\\b[^.\\n]{0,30}?\\b${N}\\s*(?:-|–|—|to|and)\\s*${N}\\b`, 'i'), why: 'age range' },
  { lang: 'en', re: new RegExp(`\\b${N}\\s*(?:-|–|—|to)\\s*${N}\\s*(?:years?|yrs?)\\s*(?:old|of age)\\b`, 'i'), why: 'age range' },
  { lang: 'en', re: new RegExp(`\\b(?:under|below|less than|younger than|not older than|no older than|not more than|not exceeding|up to|maximum(?: of)?|max\\.?)\\s*(?:the age of\\s*)?${N}\\s*(?:years?|yrs?)?\\s*(?:old|of age|y\\.?o\\.?)\\b`, 'i'), why: 'upper age limit' },
  { lang: 'en', re: new RegExp(`\\b(?:maximum|max\\.?|upper)\\s*age(?:\\s*limit)?\\s*(?:is|of|:)?\\s*${N}\\b`, 'i'), why: 'upper age limit' },
  { lang: 'en', re: new RegExp(`\\bage\\s*(?:limit|cap|ceiling)\\s*(?:is|of|:)?\\s*${N}\\b`, 'i'), why: 'upper age limit' },
  { lang: 'en', re: new RegExp(`\\bage\\s*(?:should|must|shall)\\s*(?:not\\s*(?:be\\s*)?(?:exceed|more than|above|over)|be\\s*(?:under|below|less than))\\s*${N}\\b`, 'i'), why: 'upper age limit' },
  { lang: 'en', re: new RegExp(`\\b(?:candidates?|applicants?)\\s*(?:must|should)\\s*be\\s*(?:under|below|younger than)\\s*${N}\\b`, 'i'), why: 'upper age limit' },
  { lang: 'en', re: new RegExp(`\\bage\\s*:\\s*(?:under|below|max\\.?|maximum|<)\\s*${N}\\b`, 'i'), why: 'upper age limit' },

  // --- French ---
  { lang: 'fr', re: new RegExp(`(?<![\\wÀ-ÿ])âgée?s?\\s+de\\s+${N}\\s*(?:à|-|–)\\s*${N}\\s*ans\\b`, 'i'), why: "tranche d'âge" },
  { lang: 'fr', re: new RegExp(`\\b(?:moins de|pas plus de|au plus|maximum|max\\.?)\\s*${N}\\s*ans${NOT_EXPERIENCE}`, 'i'), why: "limite d'âge" },
  { lang: 'fr', re: new RegExp(`(?<![\\wÀ-ÿ])âge\\s*(?:maximum|max\\.?|limite)\\s*(?:de|:)?\\s*${N}\\b`, 'i'), why: "limite d'âge" },
  { lang: 'fr', re: new RegExp(`(?<![\\wÀ-ÿ])âge\\s*(?:compris\\s*)?entre\\s*${N}\\s*(?:et|-)\\s*${N}\\b`, 'i'), why: "tranche d'âge" },
  { lang: 'fr', re: new RegExp(`\\bne\\s*(?:doit\\s*)?pas\\s*(?:dépasser|avoir plus de)\\s*${N}\\s*ans\\b`, 'i'), why: "limite d'âge" },

  // --- Arabic ---
  { lang: 'ar', re: new RegExp(`(?:السن|العمر|عمره|عمرها|سنه|سن)[^.\\n]{0,25}?(?:لا\\s*يزيد|لا\\s*يتجاوز|لا\\s*تزيد|لا\\s*تتجاوز|اقل\\s*من|أقل\\s*من|حتى|اقصى|أقصى)\\s*(?:عن\\s*)?${N}`), why: 'حد أقصى للعمر' },
  { lang: 'ar', re: new RegExp(`(?:السن|العمر|عمره|عمرها|سنه|سن)[^.\\n]{0,25}?(?:من|بين)\\s*${N}\\s*(?:إلى|الى|و|-|–|حتى)\\s*${N}`), why: 'نطاق عمري' },
  { lang: 'ar', re: /(?:ألا|الا|أن\s*لا|ان\s*لا|لا)\s*(?:يزيد|يتجاوز|تزيد|تتجاوز)\s*(?:عمره|عمرها|العمر|السن|سنه)/, why: 'حد أقصى للعمر' },
  { lang: 'ar', re: new RegExp(`(?:الحد\\s*الأقصى|الحد\\s*الاقصى)\\s*(?:للعمر|للسن)\\s*:?\\s*${N}`), why: 'حد أقصى للعمر' },
];

// Soft rules: coded age-biased language. Employers must rephrase; imports are excluded.
const SOFT_RULES = [
  { re: /\byoung(?:\s+and\s+|\s*,\s*|\s+)(?:dynamic|energetic|vibrant|talent|graduates?|professionals?|team)\b/i, why: '"young …" wording' },
  { re: /\b(?:recent|fresh|new)\s+graduates?\s+only\b/i, why: '"graduates only" wording' },
  { re: /\bdigital natives?\b/i, why: '"digital native" wording' },
  { re: /\bjeunes?\s+diplômée?s?\s+uniquement\b/i, why: '"jeunes diplômés uniquement"' },
  { re: /\bjeunes?\s+et\s+dynamiques?\b/i, why: '"jeune et dynamique"' },
  { re: /(?:حديث|حديثي|حديثة)\s*(?:ال)?تخرج\s*فقط/, why: '"حديثي التخرج فقط"' },
  { re: /(?:شاب|شباب)\s*(?:و\s*)?(?:طموح|نشيط|ديناميكي)/, why: '"شاب طموح"' },
];

/**
 * @param {string} text
 * @returns {{restricted: boolean, biased: boolean, reasons: string[], matches: string[]}}
 */
function detectAgeRestriction(text) {
  const t = normalize(text);
  const reasons = [];
  const matches = [];
  let restricted = false;
  let biased = false;
  for (const rule of HARD_RULES) {
    const m = t.match(rule.re);
    if (m) {
      restricted = true;
      reasons.push(rule.why);
      matches.push(m[0].trim());
    }
  }
  for (const rule of SOFT_RULES) {
    const m = t.match(rule.re);
    if (m) {
      biased = true;
      reasons.push(rule.why);
      matches.push(m[0].trim());
    }
  }
  return { restricted, biased, reasons: [...new Set(reasons)], matches: [...new Set(matches)] };
}

module.exports = { detectAgeRestriction, normalize };
