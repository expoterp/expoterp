'use strict';
const config = require('./config');
const { html, raw } = require('./html');
const { countryName, sortedCountries, WORK_TYPES, COUNTRIES } = require('./i18n');

// ---------- helpers ----------

function fmtDate(iso, lang) {
  if (!iso) return '';
  const d = new Date(iso.replace(' ', 'T') + (iso.endsWith('Z') ? '' : 'Z'));
  return d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : lang, { year: 'numeric', month: 'short', day: 'numeric' });
}

function fmtSalary(job, lang) {
  if (!job.salary_min && !job.salary_max) return '';
  const nf = new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : lang);
  const parts = [job.salary_min, job.salary_max].filter(Boolean).map((n) => nf.format(n));
  return `${parts.join(' – ')} ${job.salary_currency || ''}`.trim();
}

const csrfField = (ctx) => html`<input type="hidden" name="_csrf" value="${ctx.csrf}">`;

// Single-country sites (Egypt by default) hide the country picker entirely.
const singleCountry = () => COUNTRIES.length === 1;
const countryField = (ctx, label, name, selected, opts) => (singleCountry()
  ? html`<input type="hidden" name="${name}" value="${opts.anyLabel ? '' : COUNTRIES[0]}">`
  : html`<label for="${name}">${label}</label>${countrySelect(ctx, name, selected, opts)}`);

function countrySelect(ctx, name, selected, { anyLabel, required } = {}) {
  return html`<select id="${name}" name="${name}" ${required ? raw('required') : ''}>
    ${anyLabel ? html`<option value="">${anyLabel}</option>` : ''}
    <option value="WW" ${selected === 'WW' ? raw('selected') : ''}>${countryName('WW', ctx.lang)}</option>
    ${sortedCountries(ctx.lang).map((c) => html`<option value="${c}" ${selected === c ? raw('selected') : ''}>${countryName(c, ctx.lang)}</option>`)}
  </select>`;
}

function workTypeSelect(ctx, name, selected, anyLabel) {
  return html`<select id="${name}" name="${name}">
    ${anyLabel ? html`<option value="">${anyLabel}</option>` : ''}
    ${WORK_TYPES.map((w) => html`<option value="${w}" ${selected === w ? raw('selected') : ''}>${ctx.t('wt_' + w)}</option>`)}
  </select>`;
}

function flash(ctx) {
  if (!ctx.flash) return '';
  return html`<div class="flash flash-${ctx.flash.type}" role="status">${ctx.flash.msg}</div>`;
}

// ---------- layout ----------

function layout(ctx, { title, body, description, head }) {
  const { t, lang, user } = ctx;
  const dir = config.rtlLanguages.includes(lang) ? 'rtl' : 'ltr';
  const brand = config.brand.localName?.[lang] || config.brand.name;
  const langLinks = config.languages.map((l) => html`<a href="/lang/${l}?next=${encodeURIComponent(ctx.path)}" lang="${l}" ${l === lang ? raw('aria-current="true"') : ''}>${{ en: 'English', ar: 'العربية', fr: 'Français' }[l]}</a>`);
  return html`<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title ? `${title} · ${brand}` : `${brand} · ${config.brand.tagline[lang] || config.brand.tagline.en}`}</title>
<meta name="description" content="${description || t('hero_sub')}">
<meta name="theme-color" content="#0b5d5b">
${config.demoMode ? raw('<meta name="robots" content="noindex, nofollow">') : ''}
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/styles.css">
<script src="/prefs.js"></script>
${head || ''}
</head>
<body>
<a class="skip" href="#main">${t('skip')}</a>
<header class="site-header">
  <div class="wrap header-row">
    <a class="logo" href="/" aria-label="${brand}">
      <img src="/icon.svg" alt="" width="36" height="36"><span>${brand}</span>
    </a>
    <nav aria-label="Main" class="main-nav">
      <a href="/jobs">${t('nav_jobs')}</a>
      ${config.signups && (!user || user.role === 'employer') ? html`<a href="/employers">${t('nav_employers')}</a>` : ''}
      ${user ? html`
        <a href="/dashboard">${t('nav_dashboard')}</a>
        ${user.role === 'seeker' ? html`<a href="/profile">${t('nav_profile')}</a>` : ''}
        ${user.role === 'employer' ? html`<a href="/employer/talent">${t('talent_t')}</a><a class="btn btn-small" href="/employer/jobs/new">${t('nav_post')}</a>` : ''}
        <a href="/account">${t('nav_account')}</a>
        ${user.role === 'admin' ? html`<a href="/admin">${t('admin')}</a> <a href="/admin/ads">${t('ads_t')}</a>` : ''}
        <form method="post" action="/logout" class="inline">${csrfField(ctx)}<button class="linklike">${t('nav_logout')}</button></form>
      ` : config.signups ? html`
        <a href="/login">${t('nav_login')}</a>
        <a class="btn btn-small" href="/register">${t('nav_register')}</a>
      ` : ''}
    </nav>
  </div>
  <div class="wrap toolbar">
    <div class="langs">${langLinks}</div>
    <div class="a11y" role="group" aria-label="${t('a11y_text')}">
      <span>${t('a11y_text')}:</span>
      <button type="button" data-font="1" aria-label="${t('a11y_text')} A">A</button>
      <button type="button" data-font="2" aria-label="${t('a11y_text')} A+" class="f2">A+</button>
      <button type="button" data-font="3" aria-label="${t('a11y_text')} A++" class="f3">A++</button>
      <button type="button" data-contrast aria-pressed="false">${t('a11y_contrast')}</button>
    </div>
  </div>
</header>
${config.demoMode ? html`<div class="demo-banner" role="note"><div class="wrap">${t('demo_banner')}</div></div>` : ''}
<main id="main" class="wrap">
${flash(ctx)}
${body}
</main>
<footer class="site-footer">
  <div class="wrap">
    <p><strong>${brand}</strong> — ${config.brand.tagline[lang] || config.brand.tagline.en}</p>
    <p>${t('footer_note')}</p>
    <nav aria-label="Footer">
      <a href="/about">${t('footer_about')}</a> · <a href="/pledge">${t('footer_pledge')}</a> ·
      <a href="/privacy">${t('footer_privacy')}</a> · <a href="/terms">${t('footer_terms')}</a>
    </nav>
    <p class="muted">© ${new Date().getFullYear()} ${brand}</p>
  </div>
</footer>
<script src="/app.js" defer></script>
</body>
</html>`;
}

// ---------- components ----------

function jobCard(ctx, job) {
  const { t, lang } = ctx;
  const company = job.company_name || job.external_company || '';
  return html`<article class="job-card ${job.is_featured ? 'is-featured' : ''}">
    <h3><a href="/jobs/${job.id}">${job.title}</a></h3>
    <p class="job-meta">
      <span>${company}</span>
      ${job.pledge_signed_at ? html`<span class="badge" title="${t('pledge_badge')}">✓ ${t('pledge_badge')}</span>` : ''}
    </p>
    <p class="job-meta">
      <span>${[job.city, countryName(job.country, lang)].filter(Boolean).join(lang === 'ar' ? '، ' : ', ')}</span>
      ${job.remote ? html`<span class="tag">${t('remote')}</span>` : ''}
      <span class="tag">${t('wt_' + job.work_type)}</span>
      ${fmtSalary(job, lang) ? html`<span>${fmtSalary(job, lang)}</span>` : ''}
    </p>
    <p class="muted small">${t('posted')} ${fmtDate(job.created_at, lang)}${job.source !== 'direct' ? html` · ${t('via')} ${job.source}` : ''}</p>
  </article>`;
}

function searchForm(ctx, q = {}) {
  const { t } = ctx;
  return html`<form class="search" method="get" action="/jobs" role="search">
    <div class="field grow"><label for="q">${t('search_q')}</label><input id="q" name="q" value="${q.q || ''}" type="search" autocomplete="off"></div>
    ${singleCountry() ? '' : html`<div class="field"><label for="country">${t('search_country')}</label>${countrySelect(ctx, 'country', q.country, { anyLabel: t('search_any_country') })}</div>`}
    <div class="field"><label for="type">${t('search_type')}</label>${workTypeSelect(ctx, 'type', q.type, t('search_any_type'))}</div>
    <div class="field check"><label><input type="checkbox" name="remote" value="1" ${q.remote ? raw('checked') : ''}> ${t('search_remote')}</label></div>
    <div class="field"><button class="btn">${t('search_btn')}</button></div>
  </form>`;
}

// ---------- pages ----------

function home(ctx, { stats, featured, latest }) {
  const { t } = ctx;
  return layout(ctx, {
    body: html`
    <section class="hero">
      <h1>${t('hero_title')}</h1>
      <p class="lead">${t('hero_sub')}</p>
      ${searchForm(ctx)}
      <ul class="stats" aria-label="Statistics">
        <li><strong>${stats.jobs}</strong> ${t('stat_jobs')}</li>
        <li><strong>${stats.employers}</strong> ${t('stat_employers')}</li>
        ${singleCountry() ? '' : html`<li><strong>${stats.countries}</strong> ${t('stat_countries')}</li>`}
      </ul>
    </section>
    ${featured.length ? html`<section><h2>${t('featured')}</h2><div class="grid">${featured.map((j) => jobCard(ctx, j))}</div></section>` : ''}
    <section>
      <h2>${t('latest')}</h2>
      ${latest.length ? html`<div class="grid">${latest.map((j) => jobCard(ctx, j))}</div>` : html`<p>${t('no_results')}</p>`}
      <p><a class="btn btn-secondary" href="/jobs">${t('view_all')}</a></p>
    </section>
    <section class="why">
      <h2>${t('why_title')}</h2>
      <div class="grid three">
        <div class="card"><h3>${t('why_1_t')}</h3><p>${t('why_1')}</p></div>
        <div class="card"><h3>${t('why_2_t')}</h3><p>${t('why_2')}</p></div>
        <div class="card"><h3>${t('why_3_t')}</h3><p>${t('why_3')}</p></div>
      </div>
    </section>
    <section class="cta">
      ${config.signups ? html`<h2>${t('emp_cta_t')}</h2><p>${t('emp_cta')}</p>
      <a class="btn" href="/register?role=employer">${t('nav_post')}</a>`
      : html`<h2>${t('adv_t')}</h2><p>${t('adv')} <a href="mailto:${config.brand.supportEmail}">${config.brand.supportEmail}</a></p>`}
    </section>`,
  });
}

function jobList(ctx, { jobs, total, page, pages, q }) {
  const { t } = ctx;
  const qs = (p) => '/jobs?' + new URLSearchParams({ ...q, page: String(p) }).toString();
  return layout(ctx, {
    title: t('nav_jobs'),
    body: html`
    <h1>${t('nav_jobs')}</h1>
    ${searchForm(ctx, q)}
    <div class="result-bar">
      <p aria-live="polite"><strong>${total}</strong> ${t('results')}</p>
      ${ctx.user?.role === 'seeker' ? html`<form method="post" action="/alerts" class="inline">${csrfField(ctx)}
        ${Object.entries(q).map(([k, val]) => html`<input type="hidden" name="${k}" value="${val}">`)}
        <button class="btn btn-secondary btn-small">🔔 ${t('alert_create')}</button></form>`
        : !ctx.user && config.signups ? html`<a class="btn btn-secondary btn-small" href="/register">🔔 ${t('alert_create')}</a>` : ''}
    </div>
    ${jobs.length ? html`<div class="list">${jobs.map((j) => jobCard(ctx, j))}</div>` : html`<p>${t('no_results')}</p>`}
    ${pages > 1 ? html`<nav class="pager" aria-label="Pagination">
      ${page > 1 ? html`<a class="btn btn-secondary" href="${qs(page - 1)}">${t('prev')}</a>` : ''}
      <span>${page} / ${pages}</span>
      ${page < pages ? html`<a class="btn btn-secondary" href="${qs(page + 1)}">${t('next')}</a>` : ''}
    </nav>` : ''}`,
  });
}

function jobPostingJsonLd(job) {
  // schema.org JobPosting so listings can appear in search engines' job features.
  const data = {
    '@context': 'https://schema.org/',
    '@type': 'JobPosting',
    title: job.title,
    description: job.description,
    datePosted: (job.created_at || '').slice(0, 10),
    validThrough: job.expires_at || undefined,
    employmentType: { full_time: 'FULL_TIME', part_time: 'PART_TIME', contract: 'CONTRACTOR', consulting: 'CONTRACTOR', flexible: 'PART_TIME', volunteer: 'VOLUNTEER' }[job.work_type],
    hiringOrganization: { '@type': 'Organization', name: job.company_name || job.external_company || config.brand.name, sameAs: job.company_website || undefined },
    jobLocation: job.country && job.country !== 'WW' ? { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: job.city || undefined, addressCountry: job.country } } : undefined,
    jobLocationType: job.remote ? 'TELECOMMUTE' : undefined,
    applicantLocationRequirements: job.remote && job.country && job.country !== 'WW' ? { '@type': 'Country', name: job.country } : undefined,
    baseSalary: job.salary_min ? { '@type': 'MonetaryAmount', currency: job.salary_currency, value: { '@type': 'QuantitativeValue', minValue: job.salary_min, maxValue: job.salary_max || job.salary_min, unitText: 'MONTH' } } : undefined,
  };
  // Escape "<" so a description can never close the script tag.
  return raw(`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`);
}

function jobDetail(ctx, { job, applied, saved }) {
  const { t, lang, user } = ctx;
  const company = job.company_name || job.external_company || '';
  const isDirect = job.source === 'direct';
  return layout(ctx, {
    title: job.title,
    description: job.description.slice(0, 155),
    head: job.status === 'open' && isDirect && !config.demoMode ? jobPostingJsonLd(job) : '',
    body: html`
    <article class="job-detail">
      <p><a href="/jobs">← ${t('nav_jobs')}</a></p>
      <h1>${job.title}</h1>
      <p class="job-meta">
        <strong>${company}</strong>
        ${job.pledge_signed_at ? html`<a class="badge" href="/pledge">✓ ${t('pledge_badge')}</a>` : ''}
      </p>
      <dl class="facts">
        <div><dt>${t('country')}</dt><dd>${[job.city, countryName(job.country, lang)].filter(Boolean).join(lang === 'ar' ? '، ' : ', ')}${job.remote ? html` · ${t('remote')}` : ''}</dd></div>
        <div><dt>${t('work_type')}</dt><dd>${t('wt_' + job.work_type)}</dd></div>
        ${job.min_experience ? html`<div><dt>${t('experience_min')}</dt><dd>${job.min_experience}+ ${t('years')}</dd></div>` : ''}
        ${fmtSalary(job, lang) ? html`<div><dt>${t('salary')}</dt><dd>${fmtSalary(job, lang)}</dd></div>` : ''}
        <div><dt>${t('posted')}</dt><dd>${fmtDate(job.created_at, lang)}</dd></div>
      </dl>
      ${job.status !== 'open' ? html`<p class="flash flash-info">${t('closed')}</p>` : ''}
      <div class="description">${job.description.split(/\n{2,}/).map((p) => html`<p>${p}</p>`)}</div>
      ${!isDirect && !job.apply_contact ? html`<p class="muted small">${t('imported_note')} (${t('via')} ${job.source_ref || job.source})</p>` : ''}
      ${job.apply_contact ? html`<p class="muted small">${t('source_label')}: ${job.source_ref || job.source}</p>` : ''}
      ${job.apply_contact ? html`<p class="flash flash-info small">${t('print_note')}</p>` : ''}

      <div class="actions">
        ${job.status === 'open' ? (isDirect ? applyBlock(ctx, job, applied) : job.external_url ? html`<a class="btn" href="${job.external_url}" target="_blank" rel="noopener nofollow">${t('apply_external')} ↗</a>` : contactBlock(ctx, job)) : ''}
        ${user && user.role === 'seeker' ? html`<form method="post" action="/jobs/${job.id}/save" class="inline">${csrfField(ctx)}
          <button class="btn btn-secondary" ${saved ? raw('aria-pressed="true"') : ''}>${saved ? '★ ' + t('saved') : '☆ ' + t('save')}</button></form>` : ''}
      </div>

      <details class="report">
        <summary>${t('report')}</summary>
        <form method="post" action="/jobs/${job.id}/report">${csrfField(ctx)}
          <fieldset><legend>${t('report_reason')}</legend>
            <label><input type="radio" name="reason" value="age" checked> ${t('rr_age')}</label>
            <label><input type="radio" name="reason" value="scam"> ${t('rr_scam')}</label>
            <label><input type="radio" name="reason" value="other"> ${t('rr_other')}</label>
          </fieldset>
          <label for="details">${t('details')}</label><textarea id="details" name="details" rows="3" maxlength="1000"></textarea>
          <button class="btn btn-secondary">${t('send')}</button>
        </form>
      </details>
    </article>`,
  });
}

function contactBlock(ctx, job) {
  let c = {};
  try { c = JSON.parse(job.apply_contact || '{}'); } catch { /* ignore */ }
  const tel = (p) => String(p).replace(/[^\d+]/g, '');
  return html`<section class="how-apply"><h2>${ctx.t('how_apply')}</h2><ul>
    ${(c.emails || []).map((e) => html`<li><a href="mailto:${e}">${e}</a></li>`)}
    ${(c.phones || []).map((p) => html`<li><a href="tel:${tel(p)}" dir="ltr">${p}</a></li>`)}
    ${(c.urls || []).map((u) => html`<li><a href="${u}" target="_blank" rel="noopener nofollow">${u}</a></li>`)}
  </ul></section>`;
}

function applyBlock(ctx, job, applied) {
  const { t, user } = ctx;
  if (!user) return html`<p><a class="btn" href="/login?next=/jobs/${job.id}">${t('apply')}</a> <span class="muted">${t('login_to_apply')}</span></p>`;
  if (user.role !== 'seeker') return '';
  if (applied) return html`<p class="flash flash-ok">${t('already_applied')}</p>`;
  return html`<form method="post" action="/jobs/${job.id}/apply" class="apply">${csrfField(ctx)}
    <label for="cover_note">${t('cover_note')}</label>
    <textarea id="cover_note" name="cover_note" rows="4" maxlength="3000"></textarea>
    <button class="btn">${t('apply')}</button>
  </form>`;
}

function register(ctx, { error, values = {} }) {
  const { t } = ctx;
  const role = values.role || 'seeker';
  return layout(ctx, {
    title: t('nav_register'),
    body: html`<div class="narrow">
    <h1>${t('nav_register')}</h1>
    ${error ? html`<p class="flash flash-error" role="alert">${error}</p>` : ''}
    <form method="post" action="/register" class="stack">${csrfField(ctx)}
      <fieldset class="role-choice"><legend>${t('i_am')}</legend>
        <label><input type="radio" name="role" value="seeker" ${role === 'seeker' ? raw('checked') : ''}> ${t('role_seeker')}</label>
        <label><input type="radio" name="role" value="employer" ${role === 'employer' ? raw('checked') : ''}> ${t('role_employer')}</label>
      </fieldset>
      <label for="name">${t('name')}</label><input id="name" name="name" required maxlength="100" autocomplete="name" value="${values.name || ''}">
      <div data-show-for="employer"><label for="company">${t('company_name')}</label><input id="company" name="company" maxlength="120" autocomplete="organization" value="${values.company || ''}"></div>
      <label for="email">${t('email')}</label><input id="email" name="email" type="email" required maxlength="200" autocomplete="email" value="${values.email || ''}">
      <label for="password">${t('password')} <span class="muted">(${t('password_hint')})</span></label>
      <input id="password" name="password" type="password" required minlength="10" maxlength="200" autocomplete="new-password">
      <label class="check"><input type="checkbox" name="consent" value="1" required> ${t('consent')} (<a href="/terms" target="_blank">${t('footer_terms')}</a>, <a href="/privacy" target="_blank">${t('footer_privacy')}</a>)</label>
      <button class="btn">${t('register_btn')}</button>
    </form>
    <p>${t('have_account')} <a href="/login">${t('nav_login')}</a></p>
    </div>`,
  });
}

function login(ctx, { error, next, email }) {
  const { t } = ctx;
  return layout(ctx, {
    title: t('nav_login'),
    body: html`<div class="narrow">
    <h1>${t('nav_login')}</h1>
    ${error ? html`<p class="flash flash-error" role="alert">${error}</p>` : ''}
    <form method="post" action="/login" class="stack">${csrfField(ctx)}
      <input type="hidden" name="next" value="${next || ''}">
      <label for="email">${t('email')}</label><input id="email" name="email" type="email" required autocomplete="email" value="${email || ''}">
      <label for="password">${t('password')}</label><input id="password" name="password" type="password" required autocomplete="current-password">
      <button class="btn">${t('login_btn')}</button>
    </form>
    <p><a href="/forgot">${t('forgot')}</a></p>
    ${config.signups ? html`<p>${t('no_account')} <a href="/register">${t('nav_register')}</a></p>` : ''}
    </div>`,
  });
}

function profile(ctx, { p }) {
  const { t } = ctx;
  const types = new Set(String(p.work_types || '').split(',').filter(Boolean));
  return layout(ctx, {
    title: t('nav_profile'),
    body: html`<div class="narrow">
    <h1>${t('nav_profile')}</h1>
    <form method="post" action="/profile" class="stack">${csrfField(ctx)}
      <label for="headline">${t('headline')}</label><input id="headline" name="headline" maxlength="140" value="${p.headline}">
      ${countryField(ctx, t('country'), 'country', p.country, { anyLabel: '—' })}
      <label for="city">${t('city')}</label><input id="city" name="city" maxlength="80" value="${p.city}">
      <label for="years_experience">${t('years_exp')}</label><input id="years_experience" name="years_experience" type="number" min="0" max="70" value="${p.years_experience}">
      <label for="skills">${t('skills')}</label><input id="skills" name="skills" maxlength="500" value="${p.skills}">
      <label for="languages">${t('languages')}</label><input id="languages" name="languages" maxlength="200" value="${p.languages}">
      <fieldset><legend>${t('work_types')}</legend>
        ${WORK_TYPES.map((w) => html`<label class="check"><input type="checkbox" name="work_types" value="${w}" ${types.has(w) ? raw('checked') : ''}> ${t('wt_' + w)}</label>`)}
      </fieldset>
      <label class="check"><input type="checkbox" name="open_to_remote" value="1" ${p.open_to_remote ? raw('checked') : ''}> ${t('open_remote')}</label>
      <label for="summary">${t('summary')}</label><textarea id="summary" name="summary" rows="6" maxlength="4000">${p.summary}</textarea>
      <label for="phone">${t('phone')}</label><input id="phone" name="phone" type="tel" maxlength="40" autocomplete="tel" value="${p.phone}">
      <label class="check"><input type="checkbox" name="visible_to_employers" value="1" ${p.visible_to_employers ? raw('checked') : ''}> ${t('visible')}</label>
      <button class="btn">${t('save_btn')}</button>
    </form></div>`,
  });
}

function seekerDashboard(ctx, { apps, saved }) {
  const { t, lang } = ctx;
  return layout(ctx, {
    title: t('nav_dashboard'),
    body: html`
    <h1>${t('nav_dashboard')}</h1>
    <section><h2>${t('my_apps')}</h2>
      ${apps.length ? html`<table><thead><tr><th>${t('job_title')}</th><th>${t('company_name')}</th><th>${t('posted')}</th><th>${t('status')}</th></tr></thead><tbody>
        ${apps.map((a) => html`<tr><td><a href="/jobs/${a.job_id}">${a.title}</a></td><td>${a.company_name}</td><td>${fmtDate(a.created_at, lang)}</td><td><span class="status st-${a.status}">${t('st_' + a.status)}</span></td></tr>`)}
      </tbody></table>` : html`<p>${t('none_yet')} <a href="/jobs">${t('nav_jobs')}</a></p>`}
    </section>
    <section><h2>${t('my_saved')}</h2>
      ${saved.length ? html`<div class="grid">${saved.map((j) => jobCard(ctx, j))}</div>` : html`<p>${t('none_yet')}</p>`}
    </section>`,
  });
}

function employerDashboard(ctx, { company, jobs }) {
  const { t, lang } = ctx;
  return layout(ctx, {
    title: t('nav_dashboard'),
    body: html`
    <h1>${company.name}</h1>
    ${company.verified ? html`<p class="badge">✓ ${t('verified')}</p>` : ''}
    ${company.pledge_signed_at ? html`<p class="badge">✓ ${t('pledge_badge')}</p>` : html`<p class="flash flash-info">${t('pledge_required')} <a href="/pledge">${t('pledge_t')}</a></p>`}
    <p><a class="btn" href="/employer/jobs/new">${t('nav_post')}</a></p>
    <details class="card"><summary><strong>${t('ats_t')}</strong></summary>
      <p>${t('ats_help')}</p>
      <form method="post" action="/employer/ats" class="stack">${csrfField(ctx)}
        <label for="ats_provider">${t('ats_provider')}</label>
        <select id="ats_provider" name="ats_provider">
          <option value="">—</option>
          ${['greenhouse', 'lever', 'ashby', 'feed'].map((p) => html`<option value="${p}" ${company.ats_provider === p ? raw('selected') : ''}>${{ greenhouse: 'Greenhouse', lever: 'Lever', ashby: 'Ashby', feed: 'XML / JSON feed' }[p]}</option>`)}
        </select>
        <label for="ats_board">${t('ats_board')}</label>
        <input id="ats_board" name="ats_board" maxlength="300" value="${company.ats_board || ''}">
        <button class="btn btn-secondary">${t('save_btn')}</button>
      </form>
      ${company.ats_provider && !company.verified ? html`<p class="muted">${t('ats_needs_verify')}</p>` : ''}
    </details>
    <h2>${t('my_jobs')}</h2>
    ${jobs.length ? html`<table><thead><tr><th>${t('job_title')}</th><th>${t('posted')}</th><th>${t('status')}</th><th>${t('views')}</th><th>${t('applicants')}</th><th></th></tr></thead><tbody>
      ${jobs.map((j) => html`<tr>
        <td><a href="/jobs/${j.id}">${j.title}</a></td><td>${fmtDate(j.created_at, lang)}</td>
        <td>${j.status === 'open' ? t('open') : t('closed')}</td>
        <td>${j.view_count || 0}</td>
        <td><a href="/employer/jobs/${j.id}/applicants">${j.applicant_count}</a></td>
        <td class="nowrap">${j.status === 'open' ? html`<a class="btn btn-small" href="/employer/jobs/${j.id}/feature">★ ${t('feature_btn')}</a> ` : ''}${j.status === 'open' ? html`<form method="post" action="/employer/jobs/${j.id}/close" class="inline">${csrfField(ctx)}<button class="btn btn-small btn-secondary">${t('close_job')}</button></form>` : ''}</td>
      </tr>`)}
    </tbody></table>` : html`<p>${t('none_yet')}</p>`}`,
  });
}

function applicants(ctx, { job, apps }) {
  const { t, lang } = ctx;
  const statuses = ['submitted', 'viewed', 'shortlisted', 'interview', 'offer', 'rejected', 'hired'];
  return layout(ctx, {
    title: t('applicants'),
    body: html`
    <p><a href="/dashboard">← ${t('nav_dashboard')}</a></p>
    <h1>${t('applicants')}: ${job.title}</h1>
    ${apps.length ? apps.map((a) => html`<article class="card applicant">
      <h2>${a.name}</h2>
      <p>${a.headline || ''}</p>
      <p class="job-meta"><span>${t('experience')}: ${a.years_experience || 0} ${t('years')}</span><span>${[a.city, countryName(a.country, lang)].filter(Boolean).join(lang === 'ar' ? '، ' : ', ')}</span></p>
      ${a.skills ? html`<p><strong>${t('skills')}:</strong> ${a.skills}</p>` : ''}
      ${a.summary ? html`<p>${a.summary}</p>` : ''}
      ${a.cover_note ? html`<blockquote>${a.cover_note}</blockquote>` : ''}
      <p><strong>${t('contact_employer')}:</strong> <a href="mailto:${a.email}">${a.email}</a>${a.phone ? html` · <a href="tel:${a.phone}">${a.phone}</a>` : ''}</p>
      <form method="post" action="/employer/applications/${a.id}/status" class="inline">${csrfField(ctx)}
        <label for="st-${a.id}">${t('status')}</label>
        <select id="st-${a.id}" name="status">${statuses.map((s) => html`<option value="${s}" ${a.status === s ? raw('selected') : ''}>${t('st_' + s)}</option>`)}</select>
        <button class="btn btn-small">${t('save_btn')}</button>
      </form>
    </article>`) : html`<p>${t('none_yet')}</p>`}`,
  });
}

function newJob(ctx, { error, matches = [], values = {}, needsPledge }) {
  const { t } = ctx;
  return layout(ctx, {
    title: t('nav_post'),
    body: html`<div class="narrow">
    <h1>${t('nav_post')}</h1>
    ${needsPledge ? pledgeForm(ctx) : html`
    ${error ? html`<div class="flash flash-error" role="alert"><p>${error}</p>${matches.length ? html`<ul>${matches.map((m) => html`<li><mark>${m}</mark></li>`)}</ul>` : ''}</div>` : ''}
    <form method="post" action="/employer/jobs" class="stack">${csrfField(ctx)}
      <label for="title">${t('job_title')}</label><input id="title" name="title" required maxlength="140" value="${values.title || ''}">
      <label for="description">${t('job_desc')}</label><textarea id="description" name="description" required rows="12" maxlength="15000">${values.description || ''}</textarea>
      ${countryField(ctx, t('country'), 'country', values.country, { required: true })}
      <label for="city">${t('city')}</label><input id="city" name="city" maxlength="80" value="${values.city || ''}">
      <label for="work_type">${t('work_type')}</label>${workTypeSelect(ctx, 'work_type', values.work_type || 'full_time')}
      <label class="check"><input type="checkbox" name="remote" value="1" ${values.remote ? raw('checked') : ''}> ${t('is_remote')}</label>
      <label for="min_experience">${t('min_exp')}</label><input id="min_experience" name="min_experience" type="number" min="0" max="50" value="${values.min_experience || 0}">
      <div class="row">
        <div><label for="salary_min">${t('salary_min')}</label><input id="salary_min" name="salary_min" type="number" min="0" value="${values.salary_min || ''}"></div>
        <div><label for="salary_max">${t('salary_max')}</label><input id="salary_max" name="salary_max" type="number" min="0" value="${values.salary_max || ''}"></div>
        <div><label for="salary_currency">${t('currency')}</label><input id="salary_currency" name="salary_currency" maxlength="3" placeholder="USD" value="${values.salary_currency || ''}"></div>
      </div>
      <button class="btn">${t('publish')}</button>
    </form>`}
    </div>`,
  });
}

const PLEDGE = {
  en: [
    'We do not set upper age limits or age ranges in our job adverts or hiring decisions.',
    'We judge candidates on skills, experience and ability to do the job.',
    'We avoid age-coded wording such as "young and dynamic" or "digital natives".',
    'We offer flexible, part-time and phased-retirement options where the role allows.',
    'We accept that job posts which break this pledge may be removed.',
  ],
  ar: [
    'لا نضع حداً أقصى للعمر أو نطاقاً عمرياً في إعلاناتنا أو قرارات التوظيف.',
    'نقيّم المرشحين على أساس المهارات والخبرة والقدرة على أداء العمل.',
    'نتجنب العبارات المتحيزة للعمر مثل "شاب وطموح".',
    'نوفر خيارات العمل المرن والجزئي حيثما تسمح طبيعة الوظيفة.',
    'نقبل حذف الإعلانات التي تخالف هذا التعهد.',
  ],
  fr: [
    "Nous ne fixons ni limite d'âge ni tranche d'âge dans nos offres ou nos décisions d'embauche.",
    "Nous évaluons les candidats sur leurs compétences, leur expérience et leur capacité à faire le travail.",
    'Nous évitons les formulations liées à l’âge comme « jeune et dynamique ».',
    'Nous proposons du travail flexible ou à temps partiel lorsque le poste le permet.',
    'Nous acceptons que les offres qui enfreignent cet engagement soient retirées.',
  ],
};

function pledgeList(ctx) {
  return html`<ol class="pledge">${(PLEDGE[ctx.lang] || PLEDGE.en).map((p) => html`<li>${p}</li>`)}</ol>`;
}

function pledgeForm(ctx) {
  const { t } = ctx;
  return html`<section class="card"><h2>${t('pledge_t')}</h2>${pledgeList(ctx)}
    <form method="post" action="/employer/pledge">${csrfField(ctx)}
      <label class="check"><input type="checkbox" name="agree" value="1" required> ${t('pledge_sign')}</label>
      <button class="btn">${t('send')}</button>
    </form></section>`;
}

function pledgePage(ctx) {
  const { t } = ctx;
  return layout(ctx, { title: t('pledge_t'), body: html`<div class="narrow"><h1>${t('pledge_t')}</h1>${pledgeList(ctx)}
    <p><a class="btn" href="/register?role=employer">${t('nav_post')}</a></p></div>` });
}

function employersPage(ctx, { stats }) {
  const { t } = ctx;
  return layout(ctx, { title: t('nav_employers'), body: html`<div class="narrow">
    <h1>${t('emp_cta_t')}</h1><p class="lead">${t('emp_cta')}</p>
    <ul class="stats"><li><strong>${stats.seekers}</strong> ${t('role_seeker')}</li><li><strong>${stats.employers}</strong> ${t('stat_employers')}</li></ul>
    <h2>${t('pledge_t')}</h2>${pledgeList(ctx)}
    <p><a class="btn" href="/register?role=employer">${t('nav_register')}</a></p></div>` });
}

function adminDashboard(ctx, { stats, reports, runs, pending = [], hidden = [] }) {
  const { t, lang } = ctx;
  return layout(ctx, {
    title: t('admin'),
    body: html`
    <h1>${t('admin')}</h1>
    <ul class="stats">
      <li><strong>${stats.jobs}</strong> ${t('stat_jobs')}</li>
      <li><strong>${stats.seekers}</strong> ${t('role_seeker')}</li>
      <li><strong>${stats.employers}</strong> ${t('stat_employers')}</li>
      <li><strong>${stats.applications}</strong> ${t('my_apps')}</li>
    </ul>
    <h2>${t('open_reports')} (${reports.length})</h2>
    ${reports.length ? html`<table><thead><tr><th>${t('job_title')}</th><th>${t('report_reason')}</th><th>${t('details')}</th><th></th></tr></thead><tbody>
      ${reports.map((r) => html`<tr><td><a href="/jobs/${r.job_id}">${r.title}</a></td><td>${t('rr_' + r.reason)}</td><td>${r.details}</td>
      <td class="nowrap">
        <form method="post" action="/admin/reports/${r.id}/resolve" class="inline">${csrfField(ctx)}<button class="btn btn-small btn-secondary">${t('resolve')}</button></form>
        <form method="post" action="/admin/jobs/${r.job_id}/remove" class="inline">${csrfField(ctx)}<button class="btn btn-small btn-danger">${t('remove_job')}</button></form>
      </td></tr>`)}
    </tbody></table>` : html`<p>${t('none_yet')}</p>`}
    <p><a class="btn" href="/admin/ads">${t('ads_t')}</a></p>
    <h2>${t('hidden_jobs')} (${hidden.length})</h2>
    ${hidden.length ? html`<table><tbody>${hidden.map((j) => html`<tr><td><a href="/jobs/${j.id}">${j.title}</a></td><td>${j.n}</td>
      <td><form method="post" action="/admin/jobs/${j.id}/restore" class="inline">${csrfField(ctx)}<button class="btn btn-small btn-secondary">${t('restore')}</button></form></td></tr>`)}</tbody></table>` : html`<p>${t('none_yet')}</p>`}
    <h2>${t('pending_companies')} (${pending.length})</h2>
    ${pending.length ? html`<table><thead><tr><th>${t('company_name')}</th><th>${t('email')}</th><th>${t('country')}</th><th></th></tr></thead><tbody>
      ${pending.map((c) => html`<tr><td>${c.name}</td><td>${c.email}</td><td>${countryName(c.country, lang)}</td>
      <td><form method="post" action="/admin/companies/${c.id}/verify" class="inline">${csrfField(ctx)}<button class="btn btn-small">${t('verify_company')}</button></form></td></tr>`)}
    </tbody></table>` : html`<p>${t('none_yet')}</p>`}
    <h2>${t('ingest_runs')}</h2>
    ${runs.length ? html`<table><thead><tr><th>Source</th><th>Fetched</th><th>Imported</th><th>Duplicates</th><th>Excluded (age)</th><th>Excluded (scam)</th><th>Expired</th><th>Error</th><th>When</th></tr></thead><tbody>
      ${runs.map((r) => html`<tr><td>${r.source}</td><td>${r.fetched}</td><td>${r.imported}</td><td>${r.duplicates || 0}</td><td>${r.excluded_age}</td><td>${r.excluded_scam || 0}</td><td>${r.expired || 0}</td><td>${r.error || ''}</td><td>${fmtDate(r.ran_at, lang)}</td></tr>`)}
    </tbody></table>` : html`<p>${t('none_yet')}</p>`}`,
  });
}

function staticPage(ctx, { title, body }) {
  return layout(ctx, { title, body: html`<div class="narrow prose"><h1>${title}</h1>${body}</div>` });
}

function errorPage(ctx, { status, message }) {
  return layout(ctx, { title: String(status), body: html`<div class="narrow"><h1>${status}</h1><p>${message}</p><p><a href="/">←</a></p></div>` });
}

module.exports = { layout, singleCountry,
  csrfField, countrySelect, workTypeSelect, jobCard, fmtDate, fmtSalary,
  layout, home, jobList, jobDetail, register, login, profile, seekerDashboard, employerDashboard,
  applicants, newJob, pledgePage, employersPage, adminDashboard, staticPage, errorPage,
};
