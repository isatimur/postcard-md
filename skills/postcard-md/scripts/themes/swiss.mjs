// Swiss: a modernist poster card. Flush-left condensed grotesque, a mono
// label, hairline grid, one red disc. Nothing decorative that does not carry weight.

import { n, svg, cover } from './art.mjs';

const PAPER = '#f4f3ee';
const INK = '#111111';
const RED = '#e63a1f';

function columns(ctx) {
  const { w, h } = ctx;
  const x0 = 8;
  const x1 = w - 8;
  const out = [];
  for (let i = 0; i <= 6; i++) {
    const x = n(x0 + ((x1 - x0) * i) / 6);
    out.push(`<line x1="${x}" y1="9" x2="${x}" y2="${n(h - 9)}"/>`);
  }
  return `<g stroke="${INK}" stroke-width=".12" opacity=".22">${out.join('')}</g>`;
}

export default {
  id: 'swiss',
  label: 'Swiss modernist',
  mood: 'Flush-left condensed type, a hairline grid and one red disc.',
  fonts: ['Archivo:wdth,wght@62..125,400..900', 'IBM+Plex+Sans:wght@400;500;600', 'IBM+Plex+Mono:wght@400;500'],

  front(ctx) {
    const { w, h } = ctx;
    const bg = svg(
      ctx,
      `${cover(ctx, PAPER)}${columns(ctx)}
<circle cx="${n(w * 0.745)}" cy="${n(h * 0.38)}" r="${n(Math.min(w, h) * 0.275)}" fill="${RED}"/>
<rect x="8" y="9" width="${n(w - 16)}" height="1.1" fill="${INK}"/>
<rect x="${n(w - 8 - 6)}" y="${n(h - 9 - 6)}" width="6" height="6" fill="${INK}"/>`,
    );
    return { bg, fg: '' };
  },

  back(ctx) {
    const { w } = ctx;
    return svg(ctx, `${cover(ctx, '#f8f7f3')}<rect x="-12" y="-12" width="${n(w + 24)}" height="14.4" fill="${RED}"/>`);
  },

  css: `
.theme-swiss{background:${PAPER};color:${INK};font-family:"IBM Plex Sans","Helvetica Neue",Arial,"Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP",sans-serif}
.theme-swiss.front .f-text{left:8mm;right:8mm;top:13.6mm;bottom:8mm;display:flex;flex-direction:column}
.theme-swiss .f-greeting{font:500 2.7mm/1.2 "IBM Plex Mono",ui-monospace,Menlo,monospace;letter-spacing:.04em;text-transform:uppercase;color:${INK}}
.theme-swiss .f-headline{margin-top:auto;width:100%;height:36mm;display:flex;align-items:flex-end;font-family:"Archivo","Helvetica Neue",Arial,"Noto Sans Arabic","Noto Sans JP",sans-serif;font-stretch:72%;font-weight:800;font-size:calc(var(--s,1)*21mm);line-height:.88;letter-spacing:-.025em;color:${INK}}
.theme-swiss .f-headline .fit-in{text-align:start}
.theme-swiss .f-place{margin-top:3.2mm;padding-top:1.8mm;border-top:.35mm solid ${INK};font:500 2.7mm/1.2 "IBM Plex Mono",ui-monospace,Menlo,monospace;letter-spacing:.04em;text-transform:uppercase}
.theme-swiss.has-image .f-text{left:0;right:auto;top:auto;bottom:0;width:80mm;height:auto;padding:4.2mm 6mm 4.6mm 8mm;background:${PAPER};border-top:1.3mm solid ${RED};box-shadow:-6mm 0 0 0 ${PAPER},0 6mm 0 0 ${PAPER},-6mm 6mm 0 0 ${PAPER}}
.theme-swiss.has-image .f-headline{height:13mm;margin-top:1.6mm;font-size:calc(var(--s,1)*10.5mm)}
.theme-swiss.has-image .f-place{margin-top:2.2mm;padding-top:1.4mm;font-size:2.4mm}
.theme-swiss.back{background:#f8f7f3;color:${INK};--rule:${INK};font-family:"IBM Plex Sans","Helvetica Neue",Arial,"Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP",sans-serif}
.theme-swiss.back .panel{--pad:8mm;--side:50mm;--gut:5.5mm;--lh:7mm}
.theme-swiss.back .b-msg{top:11mm;font-size:calc(var(--s,1)*3.4mm);line-height:1.5}
.theme-swiss.back .b-div{top:11mm;border-left:.35mm solid ${INK}}
.theme-swiss.back .b-side{top:11mm}
.theme-swiss.back .stamp{border:.35mm solid ${RED};color:${RED};font:500 calc(var(--s,1)*1.8mm)/1.35 "IBM Plex Mono",ui-monospace,Menlo,monospace;letter-spacing:.06em;text-transform:uppercase}
.theme-swiss.back .addr p{font-size:calc(var(--s,1)*3.5mm);font-weight:500}
.theme-swiss.back .b-cap{font:500 calc(var(--s,1)*1.9mm)/4mm "IBM Plex Mono",ui-monospace,Menlo,monospace;letter-spacing:.05em;text-transform:uppercase}
.theme-swiss.back .b-cap .fit-in::before{content:"";display:inline-block;width:1.1mm;height:1.1mm;background:${RED};margin-inline-end:1.6mm;vertical-align:.1mm}
`,
};
