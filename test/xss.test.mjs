// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every field and theme;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderPostcard, renderPreview } from '../skills/postcard-md/scripts/lib/render.mjs';
import { THEME_IDS } from '../skills/postcard-md/scripts/themes/index.mjs';
import { validate } from '../skills/postcard-md/scripts/lib/validate.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '<b onmouseover=alert(1)>bold</b>',
  '&lt;script&gt; already escaped &amp; stays text',
];

/** The only <script> is the fit script; no tag carries an on* handler; the only <img> is the front image. */
function assertSafe(html, label) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    assert.doesNotMatch(tag.replace(/"[^"]*"/g, '""'), /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
  }
  assert.doesNotMatch(html, /<(iframe|b)\b/i, `${label}: injected tag`);
  assert.doesNotMatch(html, /<[^>]*javascript:/i, `${label}: javascript: URL in a tag`);
  assert.equal((html.match(/<img\b/gi) || []).length, (html.match(/class="f-img"/g) || []).length, `${label}: injected img`);
  assert.equal((html.match(/<svg\b/gi) || []).length, (html.match(/<svg class="(art|marks)"/g) || []).length, `${label}: injected svg`);
}

const fieldDocs = (attack) => [
  { front: { headline: attack } },
  { front: { headline: 'H', greeting: attack } },
  { front: { headline: 'H', place: attack } },
  { front: { headline: 'H' }, back: { message: attack } },
  { front: { headline: 'H' }, back: { address: [attack, attack] } },
  { front: { headline: 'H' }, back: { stamp: attack } },
  { front: { headline: 'H' }, back: { caption: attack } },
];

test('attack strings in every field and theme are escaped', () => {
  for (const attack of ATTACKS) {
    for (const doc of fieldDocs(attack)) {
      for (const theme of THEME_IDS) assertSafe(renderPostcard(doc, { theme }), `${JSON.stringify(doc).slice(0, 60)}/${theme}`);
    }
  }
});

test('the lang attribute and the image focus cannot break out of their quotes', () => {
  const html = renderPostcard({ front: { headline: 'T' }, lang: 'en" onload="alert(1)' });
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(html, 'lang');
  assert.match(validate({ front: { headline: 'T', image: 'a.png', focus: '50%" onerror="x' } }).errors.join(), /focus/);
  const img = renderPostcard({ front: { headline: 'T', image: 'https://example.com/a.png?x="><script>alert(1)</script>' } });
  assertSafe(img, 'image url');
  assert.throws(() => renderPostcard({ front: { headline: 'T', image: 'javascript:alert(1)' } }), /"front.image"/);
});

test('preview escapes too', () => {
  assertSafe(renderPreview({ front: { headline: ATTACKS[0], greeting: ATTACKS[1], place: ATTACKS[2] }, back: { message: ATTACKS[3], caption: ATTACKS[4] } }), 'preview');
});

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', '\n\n', '- ', 'مرحبا', 'שלום', '種', '🌱', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261203;
  const CASES = 250;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const doc = {
      front: { headline: text(8), greeting: text(6), place: text(6) },
      back: { message: text(40), address: [text(5), text(5)], stamp: text(4), caption: text(6) },
    };
    try {
      assertSafe(renderPostcard(doc, { theme: THEME_IDS[i % THEME_IDS.length] }), `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
