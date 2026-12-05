'use strict';
// Owner tools for print, PDF and pasted ads. Everything publishes immediately; there is no review queue.
const multer = require('multer');
const { html, raw } = require('./html');
const views = require('./views');
const { publishFile, publishText } = require('./ads/publish');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024, files: 1, fields: 10 } });

function page(ctx, { result, error, values = {} }) {
  const { t } = ctx;
  return views.layout(ctx, {
    title: t('ads_t'),
    body: html`<div class="narrow">
      <h1>${t('ads_t')}</h1>
      <p class="muted">${t('ads_help')}</p>
      ${error ? html`<p class="flash flash-error" role="alert">${error}</p>` : ''}
      ${result ? html`<section class="flash flash-ok" aria-live="polite"><h2>${t('ads_result')}</h2><ul>
        <li>${t('ads_found')}: ${result.found}</li><li><strong>${t('ads_published')}: ${result.imported}</strong></li>
        <li>${t('ads_dupes')}: ${result.duplicates}</li><li>${t('ads_age')}: ${result.excludedAge}</li><li>${t('ads_scam')}: ${result.excludedScam}</li>
        <li>${t('ads_nocontact')}: ${result.noContact}</li><li>${t('ads_notads')}: ${result.notAds}</li></ul>
        <p><a href="/jobs">${t('nav_jobs')} →</a></p></section>` : ''}
      <form method="post" action="/admin/ads?_csrf=${encodeURIComponent(ctx.csrf)}" enctype="multipart/form-data">
        <label for="source">${t('ads_source')}</label>
        <input id="source" name="source" maxlength="120" value="${values.source || ''}">
        <label for="text">${t('ads_text')}</label>
        <textarea id="text" name="text" rows="10" maxlength="100000">${values.text || ''}</textarea>
        <label for="file">${t('ads_file')}</label>
        <input id="file" name="file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp,image/tiff">
        <button class="btn">${t('ads_go')}</button>
      </form>
    </div>`,
  });
}

function registerAdRoutes(app, db, { send, requireRole, str }) {
  app.get('/admin/ads', requireRole('admin'), (req, res) => send(res, page(req.ctx, {})));

  app.post('/admin/ads', requireRole('admin'), (req, res, next) => upload.single('file')(req, res, (err) => {
    if (err) return send(res, page(req.ctx, { error: `${req.ctx.t('ads_failed')}: ${err.message}` }), 400);
    next();
  }), async (req, res) => {
    const values = { source: str(req.body.source, 120), text: str(req.body.text, 100000) };
    const opts = { source: values.source || 'Print ads', sourceRef: values.source };
    if (!req.file && !values.text.trim()) return send(res, page(req.ctx, { error: req.ctx.t('ads_empty'), values }), 400);
    try {
      const result = req.file ? await publishFile(db, req.file.buffer, opts) : publishText(db, values.text, opts);
      send(res, page(req.ctx, { result, values: { source: values.source } }));
    } catch (e) {
      send(res, page(req.ctx, { error: `${req.ctx.t('ads_failed')}: ${e.message}`, values }), 422);
    }
  });
}

module.exports = { registerAdRoutes };
