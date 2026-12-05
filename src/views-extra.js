'use strict';
const config = require('./config');
const { html, raw } = require('./html');
const { countryName, WORK_TYPES } = require('./i18n');
const v = require('./views');

const errorBox = (msg) => (msg ? html`<p class="flash flash-error" role="alert">${msg}</p>` : '');
const okBox = (msg) => (msg ? html`<p class="flash flash-ok" role="status">${msg}</p>` : '');

function forgot(ctx, { sent, error }) {
  const { t } = ctx;
  return v.layout(ctx, { title: t('forgot_t'), body: html`<div class="narrow">
    <h1>${t('forgot_t')}</h1>${errorBox(error)}
    ${sent ? okBox(t('forgot_sent')) : html`<p>${t('forgot_help')}</p>
    <form method="post" action="/forgot" class="stack">${v.csrfField(ctx)}
      <label for="email">${t('email')}</label><input id="email" name="email" type="email" required autocomplete="email">
      <button class="btn">${t('send')}</button>
    </form>`}</div>` });
}

function reset(ctx, { token, error, invalid }) {
  const { t } = ctx;
  return v.layout(ctx, { title: t('reset_t'), body: html`<div class="narrow">
    <h1>${t('reset_t')}</h1>${errorBox(error)}
    ${invalid ? html`${errorBox(t('reset_bad'))}<p><a href="/forgot">${t('forgot')}</a></p>` : html`
    <form method="post" action="/reset" class="stack">${v.csrfField(ctx)}
      <input type="hidden" name="token" value="${token}">
      <label for="password">${t('password')} <span class="muted">(${t('password_hint')})</span></label>
      <input id="password" name="password" type="password" required minlength="10" maxlength="200" autocomplete="new-password">
      <button class="btn">${t('save_btn')}</button>
    </form>`}</div>` });
}

function describeQuery(ctx, q) {
  const { t, lang } = ctx;
  const parts = [];
  if (q.q) parts.push(`"${q.q}"`);
  if (q.country) parts.push(countryName(q.country, lang));
  if (q.type) parts.push(t('wt_' + q.type));
  if (q.remote) parts.push(t('remote'));
  return parts.length ? parts.join(' · ') : t('alert_any');
}

function account(ctx, { user, alerts, error }) {
  const { t } = ctx;
  const langNames = { en: 'English', ar: 'العربية', fr: 'Français' };
  return v.layout(ctx, { title: t('account_t'), body: html`<div class="narrow">
    <h1>${t('account_t')}</h1>${errorBox(error)}
    <p><strong>${user.name}</strong> · ${user.email}</p>

    <form method="post" action="/account/lang" class="stack">${v.csrfField(ctx)}
      <label for="lang">${t('email_lang')}</label>
      <select id="lang" name="lang">${config.languages.map((l) => html`<option value="${l}" ${user.lang === l ? raw('selected') : ''}>${langNames[l]}</option>`)}</select>
      <button class="btn btn-secondary">${t('save_btn')}</button>
    </form>

    ${user.role === 'seeker' ? html`<h2>${t('alerts_t')}</h2>
      ${alerts.length ? html`<ul class="plain">${alerts.map((a) => html`<li>
        <a href="/jobs?${new URLSearchParams(JSON.parse(a.query_json)).toString()}">${describeQuery(ctx, JSON.parse(a.query_json))}</a>
        <form method="post" action="/alerts/${a.id}/delete" class="inline">${v.csrfField(ctx)}<button class="linklike">${t('alert_delete')}</button></form>
      </li>`)}</ul>` : html`<p>${t('none_yet')} <a href="/jobs">${t('nav_jobs')}</a></p>`}` : ''}

    <h2>${t('export_t')}</h2>
    <p>${t('export_help')}</p>
    <p><a class="btn btn-secondary" href="/account/export" download>${t('export_t')}</a></p>

    <h2>${t('delete_t')}</h2>
    <p>${t('delete_help')}</p>
    <form method="post" action="/account/delete" class="stack">${v.csrfField(ctx)}
      <label for="del-pw">${t('delete_confirm')}</label>
      <input id="del-pw" name="password" type="password" required autocomplete="current-password">
      <button class="btn btn-danger">${t('delete_btn')}</button>
    </form></div>` });
}

function talent(ctx, { verified, q, people }) {
  const { t, lang } = ctx;
  return v.layout(ctx, { title: t('talent_t'), body: html`
    <h1>${t('talent_t')}</h1>
    <p>${t('talent_help')}</p>
    ${!verified ? html`<p class="flash flash-info">${t('talent_verify')}</p>` : html`
    <form class="search" method="get" action="/employer/talent" role="search">
      <div class="field grow"><label for="q">${t('skills')}</label><input id="q" name="q" value="${q.q || ''}" type="search"></div>
      ${v.singleCountry() ? '' : html`<div class="field"><label for="country">${t('country')}</label>${v.countrySelect(ctx, 'country', q.country, { anyLabel: t('search_any_country') })}</div>`}
      <div class="field"><label for="min">${t('min_years')}</label><input id="min" name="min" type="number" min="0" max="60" value="${q.min || ''}"></div>
      <div class="field"><button class="btn">${t('search_btn2')}</button></div>
    </form>
    ${people.length ? html`<div class="grid">${people.map((p) => html`<article class="card">
      <h2 class="h3">${p.name}</h2>
      <p>${p.headline}</p>
      <p class="job-meta"><span>${t('experience')}: ${p.years_experience} ${t('years')}</span><span>${[p.city, countryName(p.country, lang)].filter(Boolean).join(lang === 'ar' ? '، ' : ', ')}</span></p>
      ${p.skills ? html`<p><strong>${t('skills')}:</strong> ${p.skills}</p>` : ''}
      ${p.work_types ? html`<p class="job-meta">${p.work_types.split(',').filter((w) => WORK_TYPES.includes(w)).map((w) => html`<span class="tag">${t('wt_' + w)}</span>`)}</p>` : ''}
      <p><a class="btn btn-small" href="mailto:${p.email}">${t('contact_employer')}</a></p>
    </article>`)}</div>` : html`<p>${t('no_talent')}</p>`}`}` });
}

function feature(ctx, { job, enabled, priceLabel, error }) {
  const { t, lang } = ctx;
  return v.layout(ctx, { title: t('feature_t'), body: html`<div class="narrow">
    <p><a href="/dashboard">← ${t('nav_dashboard')}</a></p>
    <h1>${t('feature_t')}</h1>${errorBox(error)}
    <h2 class="h3">${job.title}</h2>
    <p>${t('feature_help')}</p>
    ${job.featured_until && job.featured_until > new Date().toISOString().replace('T', ' ') ? html`<p class="badge">${t('featured_until')} ${v.fmtDate(job.featured_until, lang)}</p>` : ''}
    ${enabled ? html`<p><strong>${t('price')}:</strong> ${priceLabel}</p>
      <form method="post" action="/employer/jobs/${job.id}/feature">${v.csrfField(ctx)}<button class="btn">${t('pay_btn')}</button></form>`
      : html`<p class="flash flash-info">${t('pay_off')} <a href="mailto:${config.brand.supportEmail}">${config.brand.supportEmail}</a></p>`}
  </div>` });
}

module.exports = { forgot, reset, account, talent, feature };
