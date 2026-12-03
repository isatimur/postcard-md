// Engine tests: validation, rendering, layout, direction, schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, LIMITS, REQUIRED, FRONT_REQUIRED } from '../skills/postcard-md/scripts/lib/validate.mjs';
import { renderPostcard, renderPreview } from '../skills/postcard-md/scripts/lib/render.mjs';
import { messageToHtml, textDir, langDir, esc } from '../skills/postcard-md/scripts/lib/text.mjs';
import { SIZES, SIZE_IDS } from '../skills/postcard-md/scripts/lib/papers.mjs';
import { planLayout } from '../skills/postcard-md/scripts/lib/layout.mjs';
import { resolveImage, imageKind } from '../skills/postcard-md/scripts/lib/image.mjs';
import { THEMES, THEME_IDS } from '../skills/postcard-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exDir = path.join(root, 'examples');
const examples = fs.readdirSync(exDir).filter((f) => f.endsWith('.json'));
const load = (f) => JSON.parse(fs.readFileSync(path.join(exDir, f), 'utf8'));
const base = { front: { headline: 'Saltmarsh Bay' } };

test('there are at least five examples, and every example is valid and renders in every theme', () => {
  assert.ok(examples.length >= 5);
  for (const f of examples) {
    const doc = load(f);
    assert.deepEqual(validate(doc).errors, [], f);
    for (const theme of THEME_IDS) assert.match(renderPostcard(doc, { theme, baseDir: exDir }), /<article|class="face front/);
  }
});

test('there are five themes', () => assert.equal(THEME_IDS.length, 5));

test('validate: required fields, unknown fields, limits, enums', () => {
  assert.deepEqual(validate(base), { errors: [], warnings: [] });
  assert.match(validate({}).errors.join(), /"front" is required/);
  assert.match(validate({ front: {} }).errors.join(), /"front.headline" is required/);
  assert.match(validate({ ...base, colour: 'red' }).errors.join(), /unknown field "colour"/);
  assert.match(validate({ front: { headline: 'x', size: 1 } }).errors.join(), /unknown field "front.size"/);
  assert.match(validate({ ...base, back: { mesage: 'x' } }).errors.join(), /unknown field "back.mesage"/);
  assert.match(validate({ front: { headline: 'x'.repeat(49) } }).errors.join(), /49 characters; the limit is 48/);
  assert.match(validate({ ...base, theme: 'neon' }).errors.join(), /"theme" is "neon"/);
  assert.match(validate({ ...base, size: 'a3' }).errors.join(), /"size" is "a3"/);
  assert.match(validate({ ...base, lang: 'english!' }).errors.join(), /"lang"/);
  assert.match(validate({ ...base, back: { caption: 5 } }).errors.join(), /"back.caption" must be text/);
  assert.match(validate({ ...base, back: { address: 'Ada' } }).errors.join(), /list of text lines/);
  assert.match(validate({ ...base, back: { address: Array(7).fill('x') } }).errors.join(), /7 lines; the limit is 6/);
  assert.match(validate({ ...base, back: { message: 'x'.repeat(701) } }).errors.join(), /limit is 700/);
  assert.match(validate({ front: { headline: 'x', image: 'javascript:alert(1)' } }).errors.join(), /"front.image"/);
  assert.match(validate({ front: { headline: 'x', image: 'a.png', focus: '150% 10%' } }).errors.join(), /"front.focus"/);
  assert.match(validate([]).errors.join(), /one JSON object/);
  assert.equal(validate({ ...base, back: { message: 'x'.repeat(500) } }).warnings.length, 1);
});

test('limits count characters, not UTF-16 units', () => {
  assert.deepEqual(validate({ front: { headline: 'x', greeting: '🌱'.repeat(40) } }).errors, []);
  assert.equal(validate({ front: { headline: 'x', greeting: '🌱'.repeat(41) } }).errors.length, 1);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/postcard-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/postcard-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/postcard-md.schema.json to skills/postcard-md/schema.json');
  const s = JSON.parse(a);
  assert.deepEqual(s.properties.theme.enum, THEME_IDS);
  assert.deepEqual(s.properties.size.enum, SIZE_IDS);
  assert.deepEqual(s.required, REQUIRED);
  assert.deepEqual(s.properties.front.required, FRONT_REQUIRED);
  for (const [k, max] of Object.entries(LIMITS.front)) assert.equal(s.properties.front.properties[k]?.maxLength ?? max, max, k);
  for (const [k, max] of Object.entries(LIMITS.back)) assert.equal(s.properties.back.properties[k].maxLength, max, k);
  assert.equal(s.properties.back.properties.address.maxItems, LIMITS.address.lines);
  assert.equal(s.properties.back.properties.address.items.maxLength, LIMITS.address.line);
});

test('message text: paragraphs and line breaks', () => {
  assert.equal(messageToHtml('a\nb\n\nc'), '<p dir="auto">a<br>b</p><p dir="auto">c</p>');
  assert.equal(messageToHtml(''), '');
});

test('render: front then back, right page size, theme CSS, fit script', () => {
  for (const theme of THEME_IDS) {
    for (const size of SIZE_IDS) {
      const html = renderPostcard(base, { theme, size });
      const s = SIZES[size];
      assert.match(html, new RegExp(`@page\\{size:${s.w}mm ${s.h}mm;margin:0\\}`));
      assert.equal((html.match(/class="face front /g) || []).length, 1);
      assert.equal((html.match(/class="face back /g) || []).length, 1);
      assert.ok(html.indexOf('face front') < html.indexOf('face back'));
      assert.match(html, new RegExp(`theme-${theme}`));
      assert.match(html, /data-fit="pending"/);
      assert.match(html, /<title>Saltmarsh Bay<\/title>/);
    }
  }
});

test('layout: bleed, marks and sheets', () => {
  const plain = planLayout({ size: 'a6' });
  assert.deepEqual([plain.pageW, plain.pageH], [148, 105]);
  const bleed = planLayout({ size: 'a6', bleed: 3 });
  assert.deepEqual([bleed.pageW, bleed.pageH], [154, 111]);
  const marks = planLayout({ size: 'a6', bleed: 3, marks: true });
  assert.ok(marks.pageW > bleed.pageW && marks.slots[0].x > 3 + 4);
  const two = planLayout({ size: 'a6', sheet: 2 });
  assert.equal(two.slots.length, 2);
  assert.equal(two.orientation, 'portrait');
  const four = planLayout({ size: 'us4x6', sheet: 4, marks: true, bleed: 3 });
  assert.equal(four.slots.length, 4);
  assert.equal(four.paper, 'tabloid');
  // the back mirrors the front, so the two sides line up when the sheet turns
  for (let i = 0; i < 4; i++) assert.ok(Math.abs(four.slots[i].x + four.backSlots[i].x + four.w - four.pageW) < 0.01);
  assert.throws(() => planLayout({ size: 'a6', sheet: 4, sheetPaper: 'a4' }), /do not fit on A4.*a3/);
  for (const s of four.slots) assert.ok(s.x >= 6 && s.y >= 6 && s.x + four.w <= four.pageW - 6 && s.y + four.h <= four.pageH - 6);
});

test('render: bleed, marks and sheet change the page', () => {
  const html = renderPostcard(base, { bleed: 3, marks: true, sheet: 2 });
  assert.match(html, /class="marks"/);
  assert.equal((html.match(/class="slot"/g) || []).length, 4);
  assert.match(html, /--b:3mm/);
  assert.match(html, /@page\{size:210mm 297mm/);
});

test('render: options override the document; unknown theme throws', () => {
  assert.match(renderPostcard({ ...base, theme: 'swiss' }), /theme-swiss/);
  assert.match(renderPostcard({ ...base, theme: 'swiss' }, { theme: 'riso' }), /face front theme-riso/);
  assert.throws(() => renderPostcard(base, { theme: 'neon' }), /unknown theme/);
  assert.throws(() => renderPostcard(base, { size: 'a3' }), /unknown size/);
  assert.doesNotMatch(renderPostcard(base, { webfonts: false }), /fonts\.googleapis/);
  assert.match(renderPostcard(base), /fonts\.googleapis/);
});

test('render: a typographic front has no image; an image front has one', () => {
  assert.doesNotMatch(renderPostcard(base), /<img /);
  const html = renderPostcard(load('art-print.json'), { baseDir: exDir });
  assert.match(html, /<img class="f-img" src="data:image\/svg\+xml;base64,/);
  assert.match(html, /has-image/);
  assert.match(html, /object-position:50% 50%/);
});

test('images: kinds, files and errors', () => {
  assert.equal(imageKind('https://example.com/a.jpg'), 'web');
  assert.equal(imageKind('art/a.png'), 'file');
  assert.equal(imageKind('data:image/png;base64,AAAA'), 'data');
  assert.equal(imageKind('javascript:alert(1)'), null);
  assert.equal(imageKind('file:///etc/passwd'), null);
  assert.equal(imageKind('data:text/html;base64,AAAA'), null);
  assert.throws(() => resolveImage('art/dusk-study.svg'), /file path/);
  assert.throws(() => resolveImage('missing.png', exDir), /no such file/);
  assert.throws(() => resolveImage('notes.txt', exDir), /\.png, \.jpg/);
  assert.match(resolveImage('art/dusk-study.svg', exDir), /^data:image\/svg\+xml;base64,/);
});

test('preview: one pair per theme, with labels', () => {
  const html = renderPreview(base);
  assert.equal((html.match(/<figure class="pv">/g) || []).length, THEME_IDS.length);
  for (const id of THEME_IDS) assert.match(html, new RegExp(`${id} <span>· ${esc(THEMES[id].label)}`));
  assert.equal((renderPreview(base, { themes: ['swiss', 'riso', 'gallery'] }).match(/<figure/g) || []).length, 3);
});

test('right-to-left and non-Latin text', () => {
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(textDir('שלום'), 'rtl');
  assert.equal(textDir('123 hello'), 'ltr');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('pt-BR'), 'ltr');
  const doc = { lang: 'ar', front: { headline: 'تحية من الخليج', greeting: 'مرحبا' }, back: { message: 'أحضر البذور.', address: ['السيدة سلمى'] } };
  assert.deepEqual(validate(doc).errors, []);
  const html = renderPostcard(doc);
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /<span class="fit-in" dir="auto">تحية من الخليج<\/span>/);
  assert.match(html, /<p dir="auto">أحضر البذور\.<\/p>/);
  for (const text of ['種の交換会', 'Привет из Таллина', 'Água e Ação']) {
    assert.match(renderPostcard({ front: { headline: text } }), new RegExp(text));
  }
});

test('every theme has an id, label, mood, fonts, artwork and scoped CSS', () => {
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    assert.ok(Array.isArray(t.fonts) && t.fonts.length);
    const ctx = { uid: 'x', w: 148, h: 105, b: 3 };
    assert.match(t.front(ctx).bg, /<svg/);
    assert.match(t.back(ctx), /<svg/);
    for (const rule of t.css.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
  }
});
