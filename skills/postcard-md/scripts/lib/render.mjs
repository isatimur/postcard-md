// Render a postcard document to one self-contained HTML file.
// Page 1 is the front and page 2 is the back. Options add bleed, crop marks,
// and a 2-up or 4-up sheet for a home printer. A small inline script shrinks
// text until it fits its box and sets data-fit="ok" on <html>.

import { esc, langDir, messageToHtml } from './text.mjs';
import { SIZES, DEFAULT_SIZE, SIZE_IDS } from './papers.mjs';
import { planLayout, cropMarksSvg } from './layout.mjs';
import { resolveImage } from './image.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#cfd3d6;font:14px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1d232b}
.hint{max-width:640px;margin:0 auto;padding:22px 20px 0;color:#39424d;text-align:center}
.hint strong{color:#111}
body{min-width:max-content}
.sheets{display:flex;flex-direction:column;gap:30px;padding:28px 16px 56px}
.pg-wrap{flex:none;margin:0 auto}
.cap{margin-top:10px;text-align:center;color:#4a5560;font-size:13px}
.page{position:relative;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.1),0 16px 40px rgba(0,0,0,.2);overflow:hidden}
.marks{position:absolute;left:0;top:0;pointer-events:none}
.slot{position:absolute}
.face{position:absolute;left:calc(var(--b)*-1);top:calc(var(--b)*-1);width:calc(var(--w) + var(--b)*2);height:calc(var(--h) + var(--b)*2);overflow:hidden}
.face>.art{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
.f-img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;display:block}
.panel{position:absolute;left:var(--b);top:var(--b);right:var(--b);bottom:var(--b)}
.fit-in{display:block}
.f-text{position:absolute}
.f-headline{margin:0;font-weight:normal}
.f-headline .fit-in{overflow-wrap:normal}
.back .panel{--pad:7mm;--side:52mm;--gut:5mm;--lh:7mm;direction:ltr}
.b-msg{position:absolute;left:var(--pad);top:var(--pad);right:calc(var(--pad) + var(--side) + var(--gut));bottom:calc(var(--pad) + 6.5mm);overflow:hidden;overflow-wrap:break-word}
.b-msg p+p{margin-top:.55em}
.b-msg.blank{background-image:repeating-linear-gradient(to bottom,transparent 0,transparent calc(var(--lh) - .22mm),var(--rule) calc(var(--lh) - .22mm),var(--rule) var(--lh));background-position:0 calc(var(--lh)*-1 + 1.2mm)}
.b-div{position:absolute;top:var(--pad);bottom:var(--pad);right:calc(var(--pad) + var(--side));width:0}
.b-side{position:absolute;top:var(--pad);right:var(--pad);bottom:var(--pad);width:calc(var(--side) - var(--gut))}
.stamp{position:absolute;top:0;right:0;width:19mm;height:23mm;display:flex;align-items:center;justify-content:center;text-align:center;padding:1.6mm;overflow:hidden}
.stamp .fit-in{width:100%}
.addr{position:absolute;left:0;right:0;bottom:0}
.addr>*{display:block;height:var(--lh);line-height:var(--lh);border-bottom:.22mm solid var(--rule);white-space:nowrap;overflow:hidden}
.addr .fit-in{display:inline-block;white-space:nowrap;line-height:1.25}
.b-cap{position:absolute;left:var(--pad);right:calc(var(--pad) + var(--side) + var(--gut));bottom:var(--pad);height:4mm;line-height:4mm;white-space:nowrap;overflow:hidden}
.b-cap .fit-in{display:inline-block;white-space:nowrap}
.pv-grid{display:flex;flex-wrap:wrap;gap:40px 34px;justify-content:center;padding:34px 20px 56px}
.pv{display:flex;flex-direction:column;align-items:center;gap:12px}
.pv-card{position:relative;zoom:.7;box-shadow:0 1px 2px rgba(0,0,0,.1),0 14px 34px rgba(0,0,0,.2);overflow:hidden}
.pv figcaption{font:600 14px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1d232b}
.pv figcaption span{font-weight:400;color:#4a5560}
@media screen and (max-width:760px){.pg-wrap{zoom:.62}.pv-card{zoom:.5}}`;

// Shrink text in small steps until it fits its box. Runs again after web fonts
// load and before printing. Sets data-fit on <html> for the checks.
const FIT_SCRIPT = `(function(){function over(b,i){return i.offsetHeight>b.clientHeight+1||i.scrollWidth>b.clientWidth+1;}
function fit(){var bad=0;document.querySelectorAll('[data-fit=""]').forEach(function(b){var i=b.firstElementChild;if(!i)return;var min=parseFloat(b.getAttribute('data-min')||'.6');var s=1;b.style.setProperty('--s','1');while(s>min&&over(b,i)){s=Math.round((s-0.03)*100)/100;b.style.setProperty('--s',String(s));}b.setAttribute('data-scale',String(s));if(over(b,i))bad++;});document.documentElement.setAttribute('data-fit',bad?'overflow':'ok');}
fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener('load',fit);addEventListener('beforeprint',fit);})();`;

function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function pickSize(id) {
  const size = SIZES[id];
  if (!size) throw new Error(`unknown size "${id}"; use one of: ${SIZE_IDS.join(', ')}`);
  return size;
}

function fontLink(themes) {
  const families = [...new Set(themes.flatMap((t) => t.fonts || []))];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

let counter = 0;
const nextUid = () => `u${(counter = (counter + 1) % 1e6)}`;

const fit = (min, inner) => ` data-fit data-min="${min}">${inner}`;

/** The front of one card. Every user string is escaped here. */
function frontFace(doc, theme, geo, imgSrc) {
  const f = doc.front;
  const hasImage = Boolean(imgSrc);
  const ctx = { uid: nextUid(), w: geo.w, h: geo.h, b: geo.b, hasImage };
  const art = theme.front(ctx);
  const style = `--w:${geo.w}mm;--h:${geo.h}mm;--b:${geo.b}mm`;
  const img = hasImage ? `<img class="f-img" src="${esc(imgSrc)}" alt=""${f.focus ? ` style="object-position:${esc(f.focus)}"` : ''}>` : '';
  const text =
    (f.greeting ? `<p class="f-greeting" dir="auto">${esc(f.greeting)}</p>` : '') +
    `<h1 class="f-headline"${fit('.4', `<span class="fit-in" dir="auto">${esc(f.headline)}</span>`)}</h1>` +
    (f.place ? `<p class="f-place" dir="auto">${esc(f.place)}</p>` : '');
  return `<div class="face front theme-${theme.id}${hasImage ? ' has-image' : ''}" style="${style}">${hasImage ? '' : art.bg}${img}${art.fg}<div class="panel"><div class="f-text">${text}</div></div></div>`;
}

/** The back of one card. */
function backFace(doc, theme, geo) {
  const b = doc.back || {};
  const ctx = { uid: nextUid(), w: geo.w, h: geo.h, b: geo.b };
  const style = `--w:${geo.w}mm;--h:${geo.h}mm;--b:${geo.b}mm`;
  const message = b.message && b.message.trim()
    ? `<div class="b-msg"${fit('.6', `<div class="fit-in">${messageToHtml(b.message)}</div>`)}</div>`
    : '<div class="b-msg blank"></div>';
  const lines = (b.address || []).filter((l) => l.trim());
  const blanks = Math.max(0, 4 - lines.length);
  const addr =
    lines.map((l) => `<p dir="auto"${fit('.7', `<span class="fit-in">${esc(l)}</span>`)}</p>`).join('') + '<i></i>'.repeat(blanks);
  const stamp = b.stamp !== undefined ? b.stamp : 'Place stamp here';
  return `<div class="face back theme-${theme.id}" style="${style}">${theme.back(ctx)}<div class="panel">${message}<div class="b-div"></div><div class="b-side"><div class="stamp"${fit('.6', `<div class="fit-in" dir="auto">${esc(stamp)}</div>`)}</div><div class="addr">${addr}</div></div>${b.caption ? `<div class="b-cap"${fit('.6', `<span class="fit-in" dir="auto">${esc(b.caption)}</span>`)}</div>` : ''}</div></div>`;
}

function documentHtml({ doc, themes, css, body, webfonts }) {
  const lang = doc.lang || 'en';
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${langDir(lang)}" data-fit="pending">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(doc.front.headline)}</title>
${webfonts ? fontLink(themes) : ''}
<style>
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
${css}
</style>
</head>
<body>
${body}
<script>${FIT_SCRIPT}</script>
</body>
</html>
`;
}

const num = (n) => Number(n.toFixed(2));

/**
 * Render a print-ready postcard: page 1 the front, page 2 the back.
 * Options: theme, size, bleed (mm), marks, sheet (1, 2 or 4), sheetPaper, webfonts, baseDir.
 * baseDir is the folder that holds the card file; it lets "front.image" name a local file.
 */
export function renderPostcard(doc, opts = {}) {
  const { webfonts = true, baseDir } = opts;
  const theme = pickTheme(opts.theme || doc.theme || DEFAULT_THEME);
  const sizeId = opts.size || doc.size || DEFAULT_SIZE;
  const size = pickSize(sizeId);
  const bleed = opts.bleed || 0;
  const marks = Boolean(opts.marks);
  const sheet = opts.sheet || 1;
  const layout = planLayout({ size: sizeId, bleed, marks, sheet, sheetPaper: opts.sheetPaper });
  const imgSrc = doc.front.image ? resolveImage(doc.front.image, baseDir) : '';
  const geo = { w: size.w, h: size.h, b: bleed };

  const pageHtml = (face, slots, caption) => {
    const cells = slots.map(({ x, y }) => `<div class="slot" style="left:${x}mm;top:${y}mm;width:${size.w}mm;height:${size.h}mm">${face()}</div>`).join('');
    return `<figure class="pg-wrap" style="width:${layout.pageW}mm;height:${layout.pageH}mm"><div class="page" style="width:${layout.pageW}mm;height:${layout.pageH}mm">${marks ? cropMarksSvg(layout, slots) : ''}${cells}</div><figcaption class="cap">${esc(caption)}</figcaption></figure>`;
  };

  const what = `${size.label}, ${size.note}`;
  const extras = [bleed ? `${bleed} mm bleed` : '', marks ? 'crop marks' : '', sheet > 1 ? `${sheet}-up on ${layout.paper}` : ''].filter(Boolean).join(', ');
  const front = pageHtml(() => frontFace(doc, theme, geo, imgSrc), layout.slots, `Page 1: front · ${what}${extras ? ` · ${extras}` : ''}`);
  const back = pageHtml(() => backFace(doc, theme, geo), layout.backSlots, 'Page 2: back');
  const turn = layout.orientation === 'landscape' ? 'short' : 'long';
  const hint =
    sheet > 1
      ? `<p class="hint no-print"><strong>Print on both sides.</strong> Page 1 is the front and page 2 is the back. Flip on the ${turn} edge. Set scale to 100%, margins to none, and background graphics on. Cut along the crop marks or the card edges.</p>`
      : `<p class="hint no-print"><strong>Two pages.</strong> Page 1 is the front and page 2 is the back. Set scale to 100%, margins to none, and background graphics on.</p>`;
  const css = `@page{size:${layout.pageW}mm ${layout.pageH}mm;margin:0}
@media print{html,body{margin:0;padding:0;background:#fff}.hint,.cap{display:none}.sheets{display:block;padding:0;gap:0}.pg-wrap{margin:0;overflow:hidden;break-after:page;page-break-after:always}.pg-wrap:last-child{break-after:auto;page-break-after:auto}.page{box-shadow:none}}`;
  const body = `${hint}<main class="sheets">${front}${back}</main>`;
  return documentHtml({ doc, themes: [theme], css, body, webfonts });
}

/** Render the same postcard in several themes, front above back, for the user to pick one. */
export function renderPreview(doc, { themes = THEME_IDS, size, webfonts = true, baseDir } = {}) {
  const list = themes.map(pickTheme);
  const sizeId = size || doc.size || DEFAULT_SIZE;
  const s = pickSize(sizeId);
  const geo = { w: s.w, h: s.h, b: 0 };
  const imgSrc = doc.front.image ? resolveImage(doc.front.image, baseDir) : '';
  const card = (html) => `<div class="pv-card" style="width:${s.w}mm;height:${s.h}mm">${html}</div>`;
  const body = `<main class="pv-grid">${list
    .map((t) => `<figure class="pv">${card(frontFace(doc, t, geo, imgSrc))}${card(backFace(doc, t, geo))}<figcaption>${esc(t.id)} <span>· ${esc(t.label)}</span></figcaption></figure>`)
    .join('')}</main>`;
  return documentHtml({ doc, themes: list, css: '@page{size:A4 landscape;margin:8mm}', body, webfonts });
}
