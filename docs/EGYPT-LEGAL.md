# Running the site in Egypt: legal checklist

**This is not legal advice.** It was assembled from secondary sources (law-firm summaries and
translations) found by web search in December 2026. Several points are uncertain or disputed.
Take this list to an Egyptian lawyer before launch and before charging any money.

| # | Topic | What appears to apply | What the app already does | What you must do |
|---|-------|-----------------------|---------------------------|------------------|
| 1 | **Online employment platforms** — Labour Law No. 14 of 2025 | Law-firm summaries report that running employment operations electronically (websites, pages, platforms) needs a licence from the Ministry of Labour, with a one-year transition for existing platforms, and that licensed entities may not charge workers (some summaries mention a 1% first-year exception; the translated text says no fees at all). Unclear whether a site that only *publishes ads* counts as "employment operations". | Never charges seekers. Does not place or recruit. Terms say so. Blocks ads that ask candidates for fees. | **Ask a lawyer whether you need the Ministry of Labour licence.** If yes, the licence holder must be a company or sole proprietorship (reported). |
| 2 | **Personal data** — Law No. 151 of 2020; Executive Regulations by Decision No. 81 of 2025 (reported) | Most controllers need a licence/permit from the Personal Data Protection Centre (PDPC); a separate licence for transfers outside Egypt; reported compliance deadline 1 Nov 2026. | Consent checkbox, no age/birth date collected, export and delete account, minimal data, no ad trackers. | Apply to the PDPC. Prefer hosting in Egypt, or get the cross-border transfer permit (Render/most free hosts are abroad). Fill `OPERATOR_NAME` / `OPERATOR_ADDRESS`. Appoint a data-protection officer if required. |
| 3 | **Websites licence** — Law No. 180 of 2018 (Supreme Council for Media Regulation) | Article 6 is reported to require an SCMR licence to establish or manage a website in Egypt. Sources focus on news sites; application to a job board is unconfirmed. | — | Ask the lawyer whether a job-ads site needs an SCMR licence. |
| 4 | **Cybercrime** — Law No. 175 of 2018 | Duties on service providers (e.g. keeping certain logs; reported 180 days). Whether a small website counts as a "service provider" needs checking. | Server logs are produced by the host. | Ask the lawyer; set log retention accordingly. |
| 5 | **Copyright** — IP Law No. 82 of 2002 | Newspaper pages are protected; facts in a job ad generally are not (verify). | Publishes only extracted job facts with the source named; never stores or shows scans. | Prefer agreements with newspapers; do not watch e-paper links you have no right to fetch. Remove on request. |
| 6 | **Selling services** — Consumer Protection Law No. 181 of 2018; tax | If you sell featured listings: clear prices in EGP, your identity and address, refunds. Needs commercial registration and a tax card; small businesses may use the simplified regime (Law No. 6 of 2023, reported). | Payments are off by default. Paystack is set up but is **not** confirmed for Egypt. | Register a sole proprietorship before charging. Use an Egyptian gateway (e.g. Paymob or Fawry — check their terms). |
| 7 | **Age discrimination** | The Constitution (2014) has a general equality article; an explicit ban on age limits in job ads was **not** confirmed. Filtering them is your product choice, not a legal duty. | Filters age limits in Arabic/English. | — |
| 8 | **Third-party sites** | Wuzzuf, Forasna, LinkedIn, Indeed, Bayt and others forbid scraping in their terms. | No scrapers. Sources are opt-in. | Do not add them to `WATCH_URLS`. Ask for partnerships. |

## Running it alone
Everything after setup runs without you: the built-in robot (every `AUTO_INGEST_HOURS`, default 6)
imports feeds and the watch list; age and scam filters replace a reviewer; ads reported by
`REPORT_HIDE_THRESHOLD` different people (default 3) are hidden automatically; you can restore one at `/admin`.
You publish newspaper or pasted ads yourself at `/admin/ads`.

Because you are the only person behind the site, you are personally liable for it unless you
operate through a registered entity. Registering a sole proprietorship or a one-person company
is worth discussing with the lawyer.
