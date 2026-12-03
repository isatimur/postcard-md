// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>-<theme>.html  every example in every theme
//   site/shots/<theme>-front.jpg, -back.jpg   front and back of each theme's showcase example
//   site/shots/image-<theme>.jpg           the full-bleed image front in three themes
//   site/shots/sheet-2up.jpg, bleed-marks.jpg   the print modes
//   site/sitemap.xml                       the home page plus every example page
// Run: npm run site            (shots need Playwright; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderPostcard } from '../skills/postcard-md/scripts/lib/render.mjs';
import { validate } from '../skills/postcard-md/scripts/lib/validate.mjs';
import { THEME_IDS } from '../skills/postcard-md/scripts/themes/index.mjs';

const SITE_URL = 'https://isatimur.github.io/postcard-md/';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(root, 'examples');
const pageDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
rmSync(pageDir, { recursive: true, force: true });
for (const d of [pageDir, shotDir]) mkdirSync(d, { recursive: true });

// The example that shows each theme best.
export const SHOWCASE = { letterpress: 'travel-greeting', botanical: 'thank-you', swiss: 'save-the-date', riso: 'holiday-card', gallery: 'art-print' };
const IMAGE_THEMES = ['letterpress', 'swiss', 'riso'];

const load = (name) => {
  const doc = JSON.parse(readFileSync(path.join(exDir, `${name}.json`), 'utf8'));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${name}: ${errors.join('; ')}`);
  return doc;
};

const names = readdirSync(exDir).filter((f) => f.endsWith('.json')).map((f) => path.basename(f, '.json')).sort();
const pages = [];
for (const name of names) {
  const doc = load(name);
  for (const theme of THEME_IDS) {
    const out = path.join(pageDir, `${name}-${theme}.html`);
    writeFileSync(out, renderPostcard(doc, { theme, baseDir: exDir }));
    pages.push(out);
  }
}
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`].concat(pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p)}</loc></url>`));
writeFileSync(path.join(site, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { loadPlaywright, openCard } = await import('./load-playwright.mjs');
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 2 });
  const shoot = async (doc, opts, selector, file, index = 0) => {
    const html = path.join(root, '.cache', 'shot.html');
    mkdirSync(path.dirname(html), { recursive: true });
    writeFileSync(html, renderPostcard(doc, { ...opts, baseDir: exDir }));
    await openCard(page, html);
    const fit = await page.evaluate(() => document.documentElement.dataset.fit);
    if (fit !== 'ok') throw new Error(`${file}: the text does not fit`);
    const els = await page.$$(selector);
    await els[index].screenshot({ path: path.join(shotDir, file), type: 'jpeg', quality: 88 });
    console.log(`shot site/shots/${file}`);
  };
  for (const [theme, name] of Object.entries(SHOWCASE)) {
    const doc = load(name);
    await shoot(doc, { theme }, '.face', `${theme}-front.jpg`, 0);
    await shoot(doc, { theme }, '.face', `${theme}-back.jpg`, 1);
  }
  const art = load('art-print');
  for (const theme of IMAGE_THEMES) await shoot(art, { theme }, '.face', `image-${theme}.jpg`, 0);
  await shoot(load('travel-greeting'), { theme: 'letterpress', bleed: 3, marks: true }, '.page', 'bleed-marks.jpg', 0);
  await shoot(load('holiday-card'), { theme: 'riso', sheet: 2, marks: true, bleed: 3 }, '.page', 'sheet-2up.jpg', 0);
  await browser.close();
}
