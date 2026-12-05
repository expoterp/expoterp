'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { detectAgeRestriction } = require('../src/ageFilter');

const restricted = [
  'Candidates aged 25-35 are welcome to apply.',
  'Age: 22 to 30',
  'Applicants must be under 35 years old.',
  'Maximum age 40.',
  'Age limit: 45',
  'Age should not exceed 35 years',
  'Not older than 40 years of age',
  'Ideal candidate is 25–32 years old',
  'Candidats âgés de 25 à 35 ans',
  'Avoir moins de 35 ans',
  'Âge maximum : 40 ans',
  'Âge entre 23 et 30 ans',
  'ألا يزيد العمر عن 35 سنة',
  'السن من 25 إلى 35 سنة',
  'العمر لا يتجاوز ٤٠ عاما',
  'الحد الأقصى للعمر: 45',
];

const clean = [
  'At least 15 years of experience in civil engineering.',
  'Must be 18 or older (legal working age).',
  'Applicants must be 21+ to hold a driving licence.',
  'Up to 10 years of experience is welcome.',
  'Moins de 10 ans d’expérience acceptés.',
  'Salary 25-35k USD per year.',
  'Team of 20-30 engineers across Nairobi and Cairo.',
  'خبرة لا تقل عن 10 سنوات في المحاسبة',
  'We value experience and welcome applicants of all ages.',
  'Our manager Omar (عمر) leads 25 to 30 projects a year.',
];

for (const s of restricted) {
  test(`flags: ${s}`, () => {
    const r = detectAgeRestriction(s);
    assert.strictEqual(r.restricted, true, JSON.stringify(r));
  });
}

for (const s of clean) {
  test(`does not flag: ${s}`, () => {
    const r = detectAgeRestriction(s);
    assert.strictEqual(r.restricted, false, JSON.stringify(r));
    assert.strictEqual(r.biased, false, JSON.stringify(r));
  });
}

test('flags coded bias wording as biased, not restricted', () => {
  const r = detectAgeRestriction('Join our young and dynamic team!');
  assert.strictEqual(r.restricted, false);
  assert.strictEqual(r.biased, true);
});

test('normalizes Arabic-Indic digits and strips HTML', () => {
  const r = detectAgeRestriction('<p>Age: <b>٢٥-٣٥</b></p>');
  assert.strictEqual(r.restricted, true);
});
