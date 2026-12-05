// Generator for Lessa Shaghal-investor-deck.pptx (needs: npm i pptxgenjs react react-dom react-icons sharp). Edit text here and re-run, or edit the deck directly.
const pptxgen = require('pptxgenjs');
const sharp = require('sharp');
const React = require('react');
const RDS = require('react-dom/server');
const fa = require('react-icons/fa6');
const { applyTheme } = require(process.env.APPLY_THEME_PATH || './apply_theme.js');

const REPO = '/home/user/expoterp';
const OUT = `${REPO}/docs/pitch/Lessa Shaghal-investor-deck.pptx`;

const THEME = {
  name: 'Lessa Shaghal',
  headFontFace: 'Arial',
  bodyFontFace: 'Calibri',
  colors: {
    dk1: '1D2433', lt1: 'FFFFFF', dk2: '073F3E', lt2: 'EEF5F4',
    accent1: '0B5D5B', accent2: 'F2B705', accent3: '4B5565', accent4: 'A1261B', accent5: '1E6B35', accent6: 'D9DDE3',
    hlink: '0B5D5B', folHlink: '073F3E',
  },
};
const HEX = { teal: '0B5D5B', deep: '073F3E', gold: 'F2B705', ink: '1D2433', muted: '4B5565', line: 'D9DDE3', tint: 'EEF5F4', white: 'FFFFFF' };

async function icon(Comp, color = '#ffffff', size = 256) {
  const svg = RDS.renderToStaticMarkup(React.createElement(Comp, { color, size }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return 'image/png;base64,' + buf.toString('base64');
}
async function crop(file, h) {
  const buf = await sharp(file).extract({ left: 0, top: 0, width: 1280, height: h }).png().toBuffer();
  return 'image/png;base64,' + buf.toString('base64');
}

(async () => {
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_16x9'; // 10 x 5.625 in
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  pres.title = 'Lessa Shaghal investor deck';
  pres.author = 'Lessa Shaghal';
  const C = pres.SchemeColor;

  const logoWhite = `${REPO}/docs/brand/lessashaghal-logo-white.png`;
  const logo = `${REPO}/docs/brand/lessashaghal-logo.png`;

  // ---- Layouts ----
  pres.defineSlideMaster({
    title: 'Title dark',
    background: { color: C.text2 },
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 2.1, w: 8.8, h: 1.35, fontSize: 38, bold: true, color: C.background1, align: 'left', valign: 'top', margin: 0 }, text: '' } },
      { placeholder: { options: { name: 'body', type: 'body', x: 0.6, y: 3.6, w: 8.8, h: 1.2, fontSize: 20, color: C.background1, align: 'left', valign: 'top', margin: 0 }, text: '' } },
    ],
  });
  pres.defineSlideMaster({
    title: 'Content',
    background: { color: C.background1 },
    margin: [0.5, 0.5, 0.6, 0.5],
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: 0.5, y: 0.35, w: 9.0, h: 0.75, fontSize: 30, bold: true, color: C.text2, align: 'left', valign: 'middle', margin: 0 }, text: '' } },
      { image: { path: logo, x: 8.45, y: 5.2, w: 1.05, h: 0.22 } },
    ],
    slideNumber: { x: 0.5, y: 5.2, w: 0.5, h: 0.25, fontSize: 10, color: C.accent3 },
  });

  const card = (slide, x, y, w, h, fill = C.background2) =>
    slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { color: fill }, rectRadius: 0.12, objectName: 'card' });
  const iconCircle = async (slide, Comp, x, y, d = 0.55, bg = C.accent1) => {
    slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: bg }, line: { color: bg }, objectName: 'icon circle' });
    slide.addImage({ data: await icon(Comp), x: x + d * 0.22, y: y + d * 0.22, w: d * 0.56, h: d * 0.56, objectName: 'icon' });
  };
  const txt = (slide, text, o) => slide.addText(text, { isTextBox: true, margin: 0, valign: 'top', ...o });

  // 1. Title
  pres.addSection({ title: 'Opening' });
  let s = pres.addSlide({ masterName: 'Title dark', sectionTitle: 'Opening' });
  s.addImage({ path: logoWhite, x: 0.6, y: 0.8, w: 3.6, h: 0.77, objectName: 'logo' });
  s.addText('No age limit. Just ability.', { placeholder: 'title' });
  s.addText('The job platform for experienced professionals in Africa and the Middle East', { placeholder: 'body' });
  s.addNotes('Open with the promise. Lessa Shaghal connects experienced professionals, starting with people aged 40+, to employers who do not set age limits.');

  // 2. Problem
  pres.addSection({ title: 'Problem and solution' });
  s = pres.addSlide({ masterName: 'Content', sectionTitle: 'Problem and solution' });
  s.addText('Capable people are filtered out by a number', { placeholder: 'title' });
  const ads = ['"Candidates aged 25–35"', '"Must be under 35 years old"', '"Young and dynamic team"'];
  ads.forEach((a, i) => {
    card(s, 0.5, 1.35 + i * 1.12, 4.3, 0.92, 'FDECEA');
    txt(s, a, { x: 0.75, y: 1.35 + i * 1.12, w: 3.9, h: 0.92, fontSize: 18, italic: true, color: C.accent4, valign: 'middle' });
  });
  txt(s, 'Typical wording in job adverts across the region', { x: 0.5, y: 4.75, w: 4.3, h: 0.3, fontSize: 11, color: C.accent3 });
  txt(s, [
    { text: 'Age caps are still common in job ads in many of our target markets.', options: { bullet: true, breakLine: true } },
    { text: 'Experienced people are rejected before anyone reads their skills.', options: { bullet: true, breakLine: true } },
    { text: 'Employers lose proven talent, and economies lose productive years.', options: { bullet: true, breakLine: true } },
    { text: 'No major job platform in the region filters out age-capped listings (to be verified).', options: { bullet: true } },
  ], { x: 5.2, y: 1.35, w: 4.3, h: 3.4, fontSize: 16, color: C.text1, paraSpaceAfter: 10 });
  s.addNotes('Add verified statistics here before presenting, e.g. ILO or World Bank labour data for workers aged 40+ in your first target countries. No figures are included because none have been verified. The claim in the last bullet must be checked against current competitors.');

  // 3. Solution
  s = pres.addSlide({ masterName: 'Content', sectionTitle: 'Problem and solution' });
  s.addText('Lessa Shaghal removes the age barrier', { placeholder: 'title' });
  const pillars = [
    [fa.FaFilterCircleXmark, 'Age-limit filter', 'Every post and imported job is checked in English, French and Arabic. Age caps and age-coded wording are blocked.'],
    [fa.FaHandshake, 'Age-Inclusive Pledge', 'Employers must sign before posting and earn a visible badge. Violations can be reported in one click.'],
    [fa.FaUserTie, 'Built for experience', 'Flexible, part-time, consulting and remote work. Large text and high contrast. Works on low-bandwidth phones.'],
  ];
  for (let i = 0; i < 3; i++) {
    const x = 0.5 + i * 3.1;
    card(s, x, 1.35, 2.8, 3.55);
    await iconCircle(s, pillars[i][0], x + 0.3, 1.6, 0.65);
    txt(s, pillars[i][1], { x: x + 0.3, y: 2.4, w: 2.3, h: 0.7, fontSize: 17, bold: true, color: C.text2, fontFace: 'Arial' });
    txt(s, pillars[i][2], { x: x + 0.3, y: 3.15, w: 2.3, h: 1.65, fontSize: 14, color: C.text1 });
  }
  s.addNotes('Three pillars. The filter is the technical moat; the pledge is the employer-brand moat; the experience focus is the community moat.');

  // 4. Product
  pres.addSection({ title: 'Product' });
  s = pres.addSlide({ masterName: 'Content', sectionTitle: 'Product' });
  s.addText('A working product, in three languages', { placeholder: 'title' });
  const shotEn = await crop(`${REPO}/docs/screenshots/home-en.png`, 800);
  const shotAr = await crop(`${REPO}/docs/screenshots/jobs-ar.png`, 800);
  s.addImage({ data: shotEn, x: 0.5, y: 1.3, w: 4.35, h: 2.72, objectName: 'English home page screenshot', altText: 'Lessa Shaghal home page in English' });
  s.addImage({ data: shotAr, x: 5.15, y: 1.3, w: 4.35, h: 2.72, objectName: 'Arabic jobs page screenshot', altText: 'Lessa Shaghal job list in Arabic, right-to-left' });
  txt(s, 'English home page', { x: 0.5, y: 4.1, w: 4.35, h: 0.3, fontSize: 12, color: C.accent3 });
  txt(s, 'Arabic job search, right-to-left', { x: 5.15, y: 4.1, w: 4.35, h: 0.3, fontSize: 12, color: C.accent3 });
  txt(s, 'Live features: search, apply, alerts, employer dashboard, talent search, moderation, Paystack payments. 43 automated tests.', { x: 0.5, y: 4.5, w: 9, h: 0.5, fontSize: 14, color: C.text1 });
  s.addNotes('Screenshots use fictional demo data. Offer a live demo.');

  // 5. How it works
  s = pres.addSlide({ masterName: 'Content', sectionTitle: 'Product' });
  s.addText('How it works for both sides', { placeholder: 'title' });
  const flows = [
    ['Job seekers, always free', fa.FaUser, ['Create a profile that leads with experience', 'Search jobs with no age limits', 'Apply in one click and track status', 'Get new matching jobs by email']],
    ['Employers', fa.FaBuilding, ['Sign the Age-Inclusive Pledge', 'Post jobs (age limits blocked automatically)', 'Review applicants and move them through stages', 'Verified employers search opted-in talent']],
  ];
  for (let i = 0; i < 2; i++) {
    const x = 0.5 + i * 4.65;
    card(s, x, 1.35, 4.35, 3.55, i ? C.background2 : 'FFF6D6');
    await iconCircle(s, flows[i][1], x + 0.3, 1.6, 0.6, i ? C.accent1 : C.text2);
    txt(s, flows[i][0], { x: x + 1.05, y: 1.6, w: 3.1, h: 0.6, fontSize: 18, bold: true, color: C.text2, valign: 'middle', fontFace: 'Arial' });
    txt(s, flows[i][2].map((t, k, a) => ({ text: t, options: { bullet: { type: 'number' }, breakLine: k < a.length - 1 } })),
      { x: x + 0.3, y: 2.4, w: 3.8, h: 2.3, fontSize: 15, color: C.text1, paraSpaceAfter: 8 });
  }

  // 6. Business model
  pres.addSection({ title: 'Business' });
  s = pres.addSlide({ masterName: 'Content', sectionTitle: 'Business' });
  s.addText('Employers pay, job seekers never do', { placeholder: 'title' });
  const streams = [
    ['Featured listings', 'Pay to pin a job for 30 days. Built and payment-ready.', fa.FaStar],
    ['Employer plans', 'Monthly plan: unlimited posts, talent search, bulk messaging.', fa.FaLayerGroup],
    ['Age-Inclusive certification', 'Annual fee for a reviewed badge used in employer branding.', fa.FaAward],
    ['Partnerships', 'Training providers, governments, NGOs and pension funds.', fa.FaHandHoldingHeart],
  ];
  for (let i = 0; i < 4; i++) {
    const x = 0.5 + (i % 2) * 4.65, y = 1.35 + Math.floor(i / 2) * 1.8;
    card(s, x, y, 4.35, 1.6);
    await iconCircle(s, streams[i][2], x + 0.3, y + 0.3, 0.55, i === 0 ? C.accent2 : C.accent1);
    txt(s, streams[i][0], { x: x + 1.05, y: y + 0.28, w: 3.1, h: 0.4, fontSize: 17, bold: true, color: C.text2, fontFace: 'Arial' });
    txt(s, streams[i][1], { x: x + 1.05, y: y + 0.72, w: 3.1, h: 0.75, fontSize: 14, color: C.text1 });
  }
  s.addNotes('Featured listings are implemented with Paystack. Pricing to be set per market after employer interviews.');

  // 7. Go-to-market
  s = pres.addSlide({ masterName: 'Content', sectionTitle: 'Business' });
  s.addText('Go-to-market: start narrow, prove it, expand', { placeholder: 'title' });
  const steps = [
    ['1', 'Launch', 'One or two first markets. Founding employers sign the pledge.'],
    ['2', 'Community', 'Professional associations, alumni and retiree networks bring seekers.'],
    ['3', 'Search', 'Job pages are structured for search engines’ job listings (free traffic).'],
    ['4', 'Expand', 'More of Africa and the Middle East, then Europe, Canada and the US.'],
  ];
  steps.forEach(([n, h, d], i) => {
    const x = 0.5 + i * 2.32;
    s.addShape(pres.shapes.OVAL, { x: x + 0.75, y: 1.45, w: 0.6, h: 0.6, fill: { color: i === 3 ? C.accent2 : C.accent1 }, line: { color: i === 3 ? C.accent2 : C.accent1 }, objectName: 'step circle' });
    txt(s, n, { x: x + 0.75, y: 1.45, w: 0.6, h: 0.6, fontSize: 20, bold: true, color: i === 3 ? C.text1 : C.background1, align: 'center', valign: 'middle' });
    if (i < 3) s.addShape(pres.shapes.LINE, { x: x + 1.45, y: 1.75, w: 1.95, h: 0, line: { color: C.accent6, width: 1.5, endArrowType: 'triangle' }, objectName: 'arrow' });
    txt(s, h, { x, y: 2.25, w: 2.1, h: 0.45, fontSize: 18, bold: true, color: C.text2, align: 'center', fontFace: 'Arial' });
    txt(s, d, { x: x + 0.05, y: 2.75, w: 2.0, h: 1.6, fontSize: 14, color: C.text1, align: 'center' });
  });
  s.addNotes('Name the first target countries and the reasons, e.g. size of the 40+ workforce, payment coverage, legal environment.');

  // 8. Competition
  s = pres.addSlide({ masterName: 'Content', sectionTitle: 'Business' });
  s.addText('Where Lessa Shaghal fits', { placeholder: 'title' });
  const head = (t) => ({ text: t, options: { bold: true, color: HEX.white, fill: { color: HEX.teal }, fontSize: 14, valign: 'middle' } });
  const cell = (t, o = {}) => ({ text: t, options: { fontSize: 13, color: HEX.ink, valign: 'middle', ...o } });
  s.addTable([
    [head(''), head('General job boards in the region'), head('Older-worker boards (US, UK)'), head('Lessa Shaghal')],
    [cell('Focus on Africa and Middle East', { bold: true }), cell('Yes'), cell('No'), cell('Yes', { bold: true, color: HEX.teal })],
    [cell('Blocks age-capped ads', { bold: true }), cell('Not that we know of (verify)'), cell('Varies'), cell('Yes, automatically in EN/FR/AR', { bold: true, color: HEX.teal })],
    [cell('Employer age pledge', { bold: true }), cell('No (verify)'), cell('Some, e.g. AARP'), cell('Required to post', { bold: true, color: HEX.teal })],
    [cell('Arabic and French', { bold: true }), cell('Some'), cell('No'), cell('Yes', { bold: true, color: HEX.teal })],
  ], { x: 0.5, y: 1.35, w: 9.0, colW: [2.3, 2.3, 2.1, 2.3], rowH: 0.62, border: { type: 'solid', color: HEX.line, pt: 1 }, fill: { color: HEX.white }, margin: 0.08, objectName: 'competition table' });
  s.addNotes('Examples of general boards: LinkedIn, Bayt, Fuzu, BrighterMonday, Jobberman, Wuzzuf. Older-worker boards: AARP Job Board (US), Rest Less (UK), RetirementJobs (US). Verify every claim before presenting.');

  // 9. Milestones
  pres.addSection({ title: 'Plan and ask' });
  s = pres.addSlide({ masterName: 'Content', sectionTitle: 'Plan and ask' });
  s.addText('Done so far, and the next 12 months', { placeholder: 'title' });
  card(s, 0.5, 1.35, 4.35, 3.55, C.background2);
  txt(s, 'Done', { x: 0.8, y: 1.55, w: 3.8, h: 0.4, fontSize: 18, bold: true, color: C.accent1, fontFace: 'Arial' });
  txt(s, [
    'Working platform: seekers, employers, admin',
    'Age-limit filter in EN / FR / AR',
    'Email alerts, payments, talent search',
    'Brand identity and deployment kit',
  ].map((t, k, a) => ({ text: t, options: { bullet: true, breakLine: k < a.length - 1 } })), { x: 0.8, y: 2.05, w: 3.8, h: 2.7, fontSize: 15, color: C.text1, paraSpaceAfter: 8 });
  card(s, 5.15, 1.35, 4.35, 3.55, 'FFF6D6');
  txt(s, 'Next', { x: 5.45, y: 1.55, w: 3.8, h: 0.4, fontSize: 18, bold: true, color: C.text2, fontFace: 'Arial' });
  txt(s, [
    'Company, trademark, legal review',
    'Launch in the first market',
    'Sign founding pledge employers',
    'First paying employers, first hires',
  ].map((t, k, a) => ({ text: t, options: { bullet: true, breakLine: k < a.length - 1 } })), { x: 5.45, y: 2.05, w: 3.8, h: 2.7, fontSize: 15, color: C.text1, paraSpaceAfter: 8 });
  s.addNotes('Replace the Next list with numeric targets you are willing to be held to (seekers registered, pledge employers, paying employers, hires). Investors will ask for traction numbers; real numbers beat projections.');

  // 10. Ask
  s = pres.addSlide({ masterName: 'Content', sectionTitle: 'Plan and ask' });
  s.addText('The ask', { placeholder: 'title' });
  card(s, 0.5, 1.35, 3.6, 3.55, C.text2);
  txt(s, 'Raising', { x: 0.8, y: 1.6, w: 3.0, h: 0.4, fontSize: 16, color: C.background1 });
  txt(s, 'Pre-seed', { x: 0.8, y: 2.05, w: 3.0, h: 0.8, fontSize: 36, bold: true, color: C.accent2, fontFace: 'Arial' });
  txt(s, 'Amount and terms set by the founder', { x: 0.8, y: 2.95, w: 3.0, h: 0.9, fontSize: 14, color: C.background1 });
  const funds = [['Product and engineering', fa.FaCode], ['Employer sales and partnerships', fa.FaHandshake], ['Legal, compliance, trademark', fa.FaScaleBalanced], ['Community marketing', fa.FaBullhorn]];
  for (let i = 0; i < 4; i++) {
    const y = 1.35 + i * 0.9;
    await iconCircle(s, funds[i][1], 4.5, y + 0.1, 0.55);
    txt(s, funds[i][0], { x: 5.25, y: y + 0.1, w: 4.2, h: 0.55, fontSize: 17, color: C.text1, valign: 'middle' });
  }
  s.addNotes('Fill in amount, instrument (e.g. SAFE or equity) and use-of-funds percentages before sending. Have a lawyer review any investment terms.');

  // 11. Close
  pres.addSection({ title: 'Close' });
  s = pres.addSlide({ masterName: 'Title dark', sectionTitle: 'Close' });
  s.addImage({ path: logoWhite, x: 0.6, y: 0.8, w: 3.6, h: 0.77, objectName: 'logo' });
  s.addText('Experience works. Let’s prove it together.', { placeholder: 'title' });
  s.addText('Contact: founder name · email · website', { placeholder: 'body' });
  s.addNotes('Replace the contact line with real details.');

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('written', OUT);
})();
