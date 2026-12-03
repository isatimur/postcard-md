// Prove the print layout: render every example in every theme, on both card sizes and in
// four print modes (plain, bleed + crop marks, 2-up sheet, 4-up sheet), print each to PDF in
// Chromium, and require exactly two pages (front, back), text that fits, and text inside the safe area.
// Run: npm run print-check [-- outDir]   (needs Playwright, see load-playwright.mjs)
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, openCard, countPdfPages } from './load-playwright.mjs';
import { renderPostcard } from '../skills/postcard-md/scripts/lib/render.mjs';
import { validate } from '../skills/postcard-md/scripts/lib/validate.mjs';
import { SIZE_IDS } from '../skills/postcard-md/scripts/lib/papers.mjs';
import { THEME_IDS } from '../skills/postcard-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv[2] || path.join(root, '.cache', 'print-check');
mkdirSync(outDir, { recursive: true });

const EXPECTED_PAGES = 2; // front, then back
const MIN_SCALE_BODY = 0.7; // below this the fit script has shrunk the text too far to read
const MIN_SCALE_HEADLINE = 0.45;
const SAFE_MM = 3; // text must sit at least this far inside the trim edge
const MODES = {
  plain: {},
  'bleed-marks': { bleed: 3, marks: true },
  '2up': { sheet: 2, bleed: 3, marks: true },
  '4up': { sheet: 4, bleed: 3, marks: true },
};

const exDir = path.join(root, 'examples');
const examples = readdirSync(exDir).filter((f) => f.endsWith('.json')).sort();
if (!examples.length) throw new Error('no examples/*.json to check');

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage();
let failures = 0;
let total = 0;
for (const file of examples) {
  const doc = JSON.parse(readFileSync(path.join(exDir, file), 'utf8'));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  for (const theme of THEME_IDS) {
    for (const size of SIZE_IDS) {
      for (const [mode, opts] of Object.entries(MODES)) {
        const name = `${path.basename(file, '.json')}-${theme}-${size}-${mode}`;
        const html = path.join(outDir, `${name}.html`);
        writeFileSync(html, renderPostcard(doc, { theme, size, ...opts, baseDir: exDir }));
        await openCard(page, html);
        const info = await page.evaluate(
          ({ safe, minBody, minHead }) => {
            const mm = 96 / 25.4;
            const bad = [];
            for (const el of document.querySelectorAll('[data-fit=""]')) {
              const min = el.classList.contains('f-headline') ? minHead : minBody;
              if (Number(el.dataset.scale) < min) bad.push(`${el.className || el.tagName} scale ${el.dataset.scale}`);
            }
            for (const slot of document.querySelectorAll('.slot')) {
              const box = slot.getBoundingClientRect();
              for (const el of slot.querySelectorAll('.fit-in, .f-greeting, .f-place')) {
                const r = el.getBoundingClientRect();
                if (!r.width) continue;
                const tol = safe * mm - 0.5;
                if (r.left < box.left + tol || r.right > box.right - tol || r.top < box.top + tol || r.bottom > box.bottom - tol) {
                  bad.push(`${el.className || el.parentElement.className} outside the safe area`);
                }
              }
            }
            return { fit: document.documentElement.dataset.fit, bad };
          },
          { safe: SAFE_MM, minBody: MIN_SCALE_BODY, minHead: MIN_SCALE_HEADLINE },
        );
        await page.emulateMedia({ media: 'print' });
        const pdf = await page.pdf({ path: path.join(outDir, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
        await page.emulateMedia({ media: 'screen' });
        const pages = countPdfPages(pdf);
        const ok = pages === EXPECTED_PAGES && info.fit === 'ok' && !info.bad.length;
        total++;
        if (!ok) failures++;
        console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${pages} pages, fit=${info.fit}${info.bad.length ? `, ${[...new Set(info.bad)].join('; ')}` : ''}`);
      }
    }
  }
}
await browser.close();
console.log(failures ? `${failures} of ${total} layouts failed` : `all ${total} layouts print on ${EXPECTED_PAGES} pages (front, back) at a readable size (PDFs in ${path.relative(root, outDir) || outDir})`);
process.exit(failures ? 1 : 0);
