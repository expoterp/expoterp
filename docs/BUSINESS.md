# Ex-khibra: business notes

Prepared as a starting point for the founder. Nothing here is legal or financial advice. Items marked **(verify)** have not been checked against a primary source.

## 1. Name

### Ex-khibra (current working name)

- A web search on 5 Dec 2026 found **no existing use** of "Ex-khibra", "Exkhibra" or "Ex khibra". A web search is not a trademark search.
- **Risk: "Khibra" is already in use.** A hiring platform called Khibra exists, and CB Insights lists regional job platforms (Fuzu, Careerk) as its competitors. Because "Ex-khibra" contains that word and serves the same market, the owner of "Khibra" could object on confusion grounds. A trademark lawyer should assess this before you spend on branding.
- **Meaning risk:** in English, "Ex-" usually means "former", so English speakers may read the name as "former experience". It also looks like "exhibit" when written. Arabic speakers will hear خبرة (experience), which is the intended meaning.

### "Sage Jobs": not recommended

- **Sage Group** is a large software company whose products include HR and payroll software (Sage People). It owns "Sage" trademarks in the HR and recruitment software space (verify the exact registrations). Using "Sage Jobs" for a recruitment app is a high-risk choice.
- A UC Berkeley student project called "Sage" (2023) already targets ageism against older job seekers.

### Alternatives (none cleared; each needs a trademark and domain check)

| Name | Meaning | Note |
|---|---|---|
| **Rasikh** (راسخ) | "Firmly rooted, steadfast" | Works in Arabic, easy to say in English and French |
| **AbleYears** | Years of ability | Plain English, says the promise |
| **Tajriba** (تجربة) | "Experience / trial" | Common Arabic word, so harder to protect as a trademark |
| **EverAble** | Able for as long as you choose | Global, not tied to one region |
| **Seasonova** | Seasoned + new | Invented word, so easier to protect |

### Clearance steps before you commit to a name

1. Search the WIPO Global Brand Database, plus the trademark offices in your first markets (for example Egypt ITDA, Saudi SAIP, UAE Ministry of Economy, Nigeria, Kenya KIPI, South Africa CIPC). Check Nice class 35 (recruitment services), class 42 (software as a service) and class 9 (apps).
2. Check that the domain names are free (.com plus key country domains) and the social media handles.
3. File the trademark in your home country first. Consider the Madrid Protocol later for wider protection (verify which target countries are Madrid members).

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
