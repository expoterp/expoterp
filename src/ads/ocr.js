'use strict';
/**
 * Free, offline OCR for scanned newspaper pages, photos of notice boards and PDF e-papers.
 * Tesseract (English, Arabic, French) runs inside Node; no paid API, nothing leaves the server.
 * PDF pages that contain real text are read directly; scanned pages are rendered and OCR'd.
 */
const fs = require('node:fs');
const path = require('node:path');
const config = require('../config');

const LANGS = ['eng', 'ara', 'fra'];
let workerPromise = null;

/** Tesseract wants every language file in one folder; the npm data packages each ship their own. */
function langDir() {
  const dir = path.join(path.dirname(config.dbPath === ':memory:' ? path.join(process.cwd(), 'data', 'x') : path.resolve(config.dbPath)), 'tessdata');
  fs.mkdirSync(dir, { recursive: true });
  for (const l of LANGS) {
    const target = path.join(dir, `${l}.traineddata.gz`);
    if (!fs.existsSync(target)) {
      const pkg = path.dirname(require.resolve(`@tesseract.js-data/${l}/package.json`));
      fs.copyFileSync(path.join(pkg, '4.0.0_best_int', `${l}.traineddata.gz`), target);
    }
  }
  return dir;
}

async function worker() {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = require('tesseract.js');
      const w = await createWorker(LANGS, 1, { langPath: langDir(), cacheMethod: 'none' });
      await w.setParameters({ tessedit_pageseg_mode: '3', preserve_interword_spaces: '1' });
      return w;
    })();
    workerPromise.catch(() => { workerPromise = null; });
  }
  return workerPromise;
}

async function shutdown() {
  if (workerPromise) { const w = await workerPromise.catch(() => null); workerPromise = null; if (w) await w.terminate(); }
}

/** OCR one image. Returns text blocks with their position on the page. */
async function imageBlocks(buffer) {
  const w = await worker();
  const { data } = await w.recognize(buffer, {}, { blocks: true, text: true });
  return (data.blocks || [])
    .map((b) => ({ text: String(b.text || '').trim(), bbox: b.bbox, confidence: b.confidence }))
    .filter((b) => b.text);
}

/** Each PDF page becomes either its own text (digital PDF) or OCR blocks (scanned PDF). Max 20 pages. */
async function pdfPages(buffer, { maxPages = 20 } = {}) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const { createCanvas } = require('@napi-rs/canvas');
  const task = getDocument({ data: new Uint8Array(buffer), isEvalSupported: false });
  const doc = await task.promise;
  const pages = [];
  for (let n = 1; n <= Math.min(doc.numPages, maxPages); n++) {
    const page = await doc.getPage(n);
    const content = await page.getTextContent();
    const text = textFromItems(content.items);
    if (text.replace(/\s/g, '').length > 200) { pages.push({ text }); continue; }
    const vp = page.getViewport({ scale: 2 });
    const canvas = createCanvas(Math.ceil(vp.width), Math.ceil(vp.height));
    await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp, canvas }).promise;
    pages.push({ blocks: await imageBlocks(canvas.toBuffer('image/png')) });
  }
  await task.destroy();
  return pages;
}

/** Rebuild lines and paragraph gaps from pdf.js text items. */
function textFromItems(items) {
  const lines = [];
  for (const it of items) {
    if (!it.transform) continue;
    const y = it.transform[5];
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - y) <= Math.max(2, (it.height || 0) * 0.3)) last.str += it.str;
    else if (it.str.trim()) lines.push({ y, str: it.str, h: it.height || 0 });
  }
  const gaps = lines.slice(1).map((l, i) => Math.abs(lines[i].y - l.y)).sort((a, b) => a - b);
  const normal = gaps[Math.floor(gaps.length / 2)] || 0;
  let out = '';
  lines.forEach((l, i) => {
    if (i) out += Math.abs(lines[i - 1].y - l.y) > normal * 1.5 ? '\n\n' : '\n';
    out += fixArabic(l.str.trim());
  });
  return out;
}

/** Some PDFs store Arabic as presentation-form glyphs in visual (reversed) order. Put it back. */
function fixArabic(line) {
  if (!/[ﭐ-﷿ﹰ-﻿]/.test(line)) return line;
  const rev = [...line].reverse().join('');
  return rev.replace(/[\x21-\x7E]+/g, (run) => [...run].reverse().join('')).normalize('NFKC');
}

const isPdf = (buf) => buf.subarray(0, 5).toString('latin1') === '%PDF-';
const isImage = (buf) => {
  const h = buf.subarray(0, 12);
  return (h[0] === 0xff && h[1] === 0xd8) || h.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    || h.subarray(0, 4).toString('latin1') === 'RIFF' && h.subarray(8, 12).toString('latin1') === 'WEBP'
    || ['II*\0', 'MM\0*'].includes(h.subarray(0, 4).toString('latin1'));
};

/**
 * Turn any file into "pages": [{ text } | { blocks }]. The file type is decided from its bytes,
 * never from its name or the type the uploader claimed.
 */
async function readFile(buffer) {
  if (isPdf(buffer)) return pdfPages(buffer);
  if (isImage(buffer)) return [{ blocks: await imageBlocks(buffer) }];
  const text = buffer.toString('utf8');
  if (/�/.test(text.slice(0, 2000))) throw new Error('Unsupported file type. Use a PDF, JPG, PNG, WEBP or TIFF, or paste the text.');
  return [{ text }];
}

module.exports = { readFile, imageBlocks, pdfPages, isPdf, isImage, shutdown, textFromItems, fixArabic };
