'use strict';
// Static content pages. The Terms and Privacy texts are DRAFT TEMPLATES written by
// an AI, not legal advice. Have a qualified lawyer in your country of incorporation
// review them before launch.
const config = require('./config');
const { html } = require('./html');

const egypt = config.market.join() === 'EG';
const owner = process.env.OPERATOR_NAME || '[Operator legal name]';
const address = process.env.OPERATOR_ADDRESS || '[Registered address in Egypt]';
const draftNotice = html`<p class="flash flash-info"><strong>Draft.</strong> This text is a template and has not been reviewed by a lawyer.</p>`;

module.exports = {
  about: () => ({
    title: 'About',
    body: html`
      <p>${config.brand.name} (لسه شغّال, Egyptian Arabic for "still working") is a job platform for experienced professionals, with a focus on people aged 40 and over${egypt ? ' in Egypt' : ' in Africa and the Middle East'}.</p>
      <p>Many job adverts in the region still set upper age limits such as "under 35". We do not publish them. Every job posted on ${config.brand.name}, and every job imported from partner feeds, is checked automatically for age limits and age-biased wording in English, French and Arabic. Job seekers can report anything we miss.</p>
      <p>Job seekers use ${config.brand.name} for free. Employers can post jobs for free after signing the Age-Inclusive Pledge.</p>
      <p>Contact: <a href="mailto:${config.brand.supportEmail}">${config.brand.supportEmail}</a></p>`,
  }),
  privacy: () => ({
    title: 'Privacy Policy',
    body: html`${draftNotice}
      <h2>What we collect</h2>
      <ul>
        <li>Account data: name, email address, password (stored only as a one-way hash).</li>
        <li>Profile data you choose to add: headline, location, years of experience, skills, languages, work preferences, summary, phone number.</li>
        <li>Applications you send and the notes you write.</li>
        <li>A session cookie that keeps you signed in, and preference cookies for language, text size and contrast.</li>
      </ul>
      <p>We do not ask for your date of birth or age, and we do not show your age to employers.</p>
      <h2>How we use it</h2>
      <p>To run the service. When you apply to a job, the employer sees your profile, email address, phone number (if given) and your note. If you allow it, verified employers can find your profile.</p>
      <h2>What we do not do</h2>
      <p>We do not sell personal data. We do not use third-party advertising trackers.</p>
      <h2>Your rights</h2>
      <p>You can see, correct, export or delete your data. Email <a href="mailto:${config.brand.supportEmail}">${config.brand.supportEmail}</a>.</p>
      ${egypt ? html`<h2>Controller and Egyptian law</h2>
      <p>The data controller is ${owner}, ${address}. We process personal data under Egypt's Personal Data Protection Law No. 151 of 2020 and its Executive Regulations, on the basis of your consent given when you register, which you can withdraw at any time by deleting your account.</p>
      <p>Where our servers or email providers are outside Egypt, your data is transferred abroad only as the law and the Personal Data Protection Centre allow. We keep technical logs only as long as Egyptian law requires.</p>
      <p>Contact details printed in job advertisements belong to the employers who published them. To have your details removed from an ad, email us and we will remove them.</p>` : ''}
      <h2>Applicable laws (to be confirmed by counsel)</h2>
      <p>Depending on where users live, these may include Egypt's Personal Data Protection Law (Law 151 of 2020), Saudi Arabia's PDPL, the UAE PDPL (Federal Decree-Law 45 of 2021), Nigeria's Data Protection Act 2023, Kenya's Data Protection Act 2019, South Africa's POPIA, Morocco's Law 09-08, and the EU GDPR when expanding to Europe.</p>`,
  }),
  terms: () => ({
    title: 'Terms of Use',
    body: html`${draftNotice}
      <h2>The service</h2>
      <p>${config.brand.name} connects job seekers and employers. We are not a party to any employment relationship.</p>
      <h2>Rules for employers</h2>
      <ul>
        <li>No upper age limits, age ranges or age-biased wording in job posts.</li>
        <li>No fees charged to candidates. No fake, misleading or pyramid-scheme listings.</li>
        <li>Use candidate data only to recruit for the job they applied to.</li>
      </ul>
      <h2>Rules for job seekers</h2>
      <p>Give accurate information. Do not misuse employers' contact details.</p>
      <h2>Imported listings and newspaper ads</h2>
      <p>Some jobs come from third-party feeds or are summarised from advertisements already published in newspapers and other public sources. We name the source, publish only the job facts, and are not responsible for the advertiser's content. Always check an offer with the employer.</p>
      <h2>What we are not</h2>
      <p>${config.brand.name} publishes job advertisements. We do not recruit, place or employ anyone, and we never charge job seekers. Never pay anyone who promises you a job; report the ad instead.</p>
      ${egypt ? html`<h2>Governing law</h2><p>These terms are governed by the laws of the Arab Republic of Egypt. Operator: ${owner}, ${address}.</p>` : ''}
      <h2>Removal</h2>
      <p>We can remove listings or accounts that break these rules.</p>
      <h2>Paid services</h2>
      <p>Job seekers will never be charged to apply. Employers may buy optional upgrades such as featured listings.</p>`,
  }),
};
