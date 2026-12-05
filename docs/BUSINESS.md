# EverAble: business notes

Prepared as a starting point for the founder. Nothing here is legal or financial advice. Items marked **(verify)** have not been checked against a primary source.

## 1. Name

### EverAble (chosen working name)

"Able for ever": you can keep working for as long as you are able. It reads the same way in English and French, and is easy to say for Arabic speakers.

Web check on 5 Dec 2026. This is not a full trademark search:
- **A US trademark application for "EVERABLE" exists.** Serial 99859476, filed 2 Jun 2026, not yet examined. The record lists bath mats, but also shows Class 9, which covers software and apps, so the record looks inconsistent. If it does cover Class 9 and the application succeeds, it could block "EverAble" for an app **in the US**. That matters for the later US expansion, not for launching in Africa or the Middle East. Check the official USPTO record (TSDR, serial 99859476).
- **"EverAbility Group"** is an Australian disability-services organization. It is a different name in a different field and region, so the risk looks low (verify).
- No job platform called EverAble was found.

**Before you spend on branding:**
1. Ask a trademark lawyer to search, in Nice classes 9, 35 and 42, the WIPO Global Brand Database and the trademark offices of your first markets: Egypt (ITDA), Saudi Arabia (SAIP), UAE, Nigeria, Kenya (KIPI), South Africa (CIPC) and Morocco (OMPIC).
2. File "EverAble" in your home country as early as possible. Trademark rights in most of these countries go to whoever files first (verify per country).
3. Register domains (for example everable.com, .africa, and country domains) and social media handles. Availability has not been checked.
4. Consider a distinctive logo and a two-word mark (for example "EverAble Jobs") to strengthen the filing.

### Names considered and dropped

- **Ex-khibra:** the hiring platform "Khibra" already operates in the region, so there is a confusion risk. In English, "Ex-" also reads as "former".
- **Sage Jobs:** Sage Group sells HR software (Sage People). A UC Berkeley project called "Sage" also targets ageism.
- **Still available as backups (unchecked):** Rasikh (راسخ), AbleYears, Seasonova.

To rename the app, change `BRAND_NAME` in `.env`, or the default in `src/config.js`, and the app manifest.

## 2. Legal ownership

- **Incorporate a company** and assign all code and brand rights to it. Investors fund companies, not individuals.
- **IP assignment:** this repository was generated with AI assistance for you. Ask your lawyer how copyright in AI-assisted code is treated in your jurisdiction (verify). The practical protection is your company's ownership of the trademark, domain, data and running service.
- **Dependency licence:** Express is MIT-licensed. Node.js is MIT-licensed.
- **Data protection:** you will process CVs and contact details. Register or appoint a data protection contact where the law requires it. The relevant laws are listed on the Privacy page (Egypt Law 151/2020, Saudi PDPL, UAE PDPL, Nigeria NDPA 2023, Kenya DPA 2019, South Africa POPIA, Morocco 09-08; GDPR for Europe later). Some of these laws limit transferring data across borders, which affects where you host (verify per country).
- **Age discrimination law differs by country.** Several MENA countries do not prohibit age limits in job ads (verify per country). Your platform's rule is a house policy that you enforce through the Terms, and that is lawful. Do not claim that employers "break the law" unless counsel confirms it for that country.
- **Job feeds:** follow each provider's API terms. Some require attribution, and some forbid republishing to search engines. The app therefore does not add JobPosting search data to imported jobs.
- **Never charge job seekers to apply.** Several countries regulate or ban fees charged to candidates by recruitment agencies (verify), and it would undermine trust.

## 3. Monetization (legal, seekers always free)

| Stream | How | Status in code |
|---|---|---|
| Featured listings | Employers pay to pin a job and add a gold border for 30 days | Admin "feature" action exists. Add payment |
| Employer plans | Monthly plan: unlimited posts, candidate search, bulk messaging, verified badge | Roadmap |
| Verified Age-Inclusive Employer certification | Annual fee for a reviewed badge that employers can use in their own employer branding | Pledge and badge exist. Add a review process |
| Sponsored training | Upskilling partners (digital skills, certifications) pay for placement | Roadmap |
| Government and NGO contracts | Active-ageing and employment programmes, and pension funds, pay for placement services or reports | Sales |
| Anonymized market reports | Aggregate hiring and skills data sold to employers or policymakers. Only with consent and data-protection compliance | Roadmap |
| Ads | Possible, but they add trackers and slow pages on mobile data. Keep as a last resort | Not recommended |

**Payments:** Paystack and Flutterwave (Africa), and PayTabs, Checkout.com or Stripe where available (MENA). Most are free to integrate and charge a fee per transaction, with no monthly cost (verify current pricing and country coverage).

## 4. What investors will ask, and the honest answers

- **Traction is what matters.** An MVP alone rarely raises money. Aim for measurable numbers first: registered seekers, employers who signed the pledge, applications, hires and repeat employers.
- **Market data:** cite primary sources such as ILO, World Bank and national statistics offices for 40+ unemployment and labour participation in your target countries. I have not included figures because I could not verify them here.
- **Defensibility:** the age filter in three languages, the employer pledge and certification, the community of experienced professionals, and partnerships. A job board is otherwise easy to copy.
- **Competition:** general boards (LinkedIn, Bayt, Fuzu, BrighterMonday, Jobberman, Wuzzuf and others) and older-worker boards in other regions (AARP Job Board, Rest Less, RetirementJobs). None of the general boards in your region focus on age inclusion (verify before claiming it).
- **Unit economics:** the cost to acquire an employer, average revenue per employer, and hosting cost per user (very low with this architecture).

A short pitch deck can be produced from these notes on request.

## 5. Roadmap

**Before public launch**
1. Lawyer review of Terms and Privacy; company incorporation; trademark filing.
2. Native-speaker review of Arabic and French.
3. Email provider (password reset, application notifications, job alerts). Several have free tiers (verify).
4. Domain, HTTPS hosting, daily backups, error monitoring.
5. Employer verification (business registration check) to keep out scams.

**Next 3–6 months**
- Job alerts by email and WhatsApp (WhatsApp Business API is paid per message (verify)).
- CV upload and CV builder that leaves out age, photo and date of birth.
- Payments for featured listings and employer plans.
- Skills-based matching score between profiles and jobs.
- Installable app (PWA offline support), and later Android first, since Android dominates mobile use across much of Africa (verify per country).

**Expansion**
- Add countries in Europe, Canada and the US: add country codes in `src/i18n.js`, add feeds, and add GDPR, PIPEDA (Canada) and US state-law compliance. The US ADEA protects workers aged 40+ from age discrimination, which supports the positioning there (verify scope).

## 6. Free tools you already have connected (from this Claude session)

- **Canva:** logo, social posts and an investor deck design.
- **Google Docs, Sheets and Slides:** business plan, financial model, pitch deck.
- **Gmail and Calendar:** employer outreach drafts and meetings. Nothing is sent without your approval.
- **Indeed connector:** research job-market demand. Republishing Indeed listings is not permitted.

Some connectors may charge per use or need a paid plan. Check before using them.
