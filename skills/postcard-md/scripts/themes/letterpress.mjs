// Letterpress: a vintage travel postcard. Deep navy, ivory ink, a mustard sun
// over layered hills. Fat display serif, spaced caps, an old-style text face.

import { n, svg, cover, grain } from './art.mjs';

const NAVY = '#0f2b3b';
const IVORY = '#f4ecd8';
const SUN = '#f0b840';
const CORAL = '#e0644a';
const PAPER = '#f4ecda';

function rays(cx, cy) {
  const out = [];
  const count = 40;
  for (let i = 0; i < count; i += 2) {
    const a1 = (i / count) * 2 * Math.PI;
    const a2 = ((i + 1) / count) * 2 * Math.PI;
    const r = 220;
    out.push(`M${n(cx)} ${n(cy)}L${n(cx + r * Math.cos(a1))} ${n(cy + r * Math.sin(a1))}L${n(cx + r * Math.cos(a2))} ${n(cy + r * Math.sin(a2))}Z`);
  }
  return `<path d="${out.join('')}" fill="#1f6178" opacity=".42"/>`;
}

function frame(ctx, color) {
  const { w, h } = ctx;
  const corners = [[6.6, 6.6], [w - 6.6, 6.6], [6.6, h - 6.6], [w - 6.6, h - 6.6]]
    .map(([x, y]) => `<rect x="${n(x - 1.1)}" y="${n(y - 1.1)}" width="2.2" height="2.2" fill="${color}" transform="rotate(45 ${n(x)} ${n(y)})"/>`)
    .join('');
  return `<rect x="4.4" y="4.4" width="${n(w - 8.8)}" height="${n(h - 8.8)}" fill="none" stroke="${color}" stroke-width=".55"/><rect x="6.6" y="6.6" width="${n(w - 13.2)}" height="${n(h - 13.2)}" fill="none" stroke="${color}" stroke-width=".22"/>${corners}`;
}

function bird(x, y, s = 1) {
  return `<path d="M${x} ${y}q${n(1.6 * s)} ${n(-1.6 * s)} ${n(3.2 * s)} 0q${n(1.6 * s)} ${n(-1.6 * s)} ${n(3.2 * s)} 0" fill="none" stroke="${IVORY}" stroke-width=".32" stroke-linecap="round"/>`;
}

export default {
  id: 'letterpress',
  label: 'Letterpress travel',
  mood: 'Vintage travel print: navy ink, a mustard sun, a fat display serif.',
  fonts: ['Abril+Fatface', 'Josefin+Sans:wght@400;600', 'IM+Fell+English:ital@0;1'],

  front(ctx) {
    const { w, h } = ctx;
    const g = grain(ctx, { id: 'g', rgb: '0.97 0.93 0.84', opacity: 0.24 });
    const cx = w / 2;
    const cy = h * 0.73;
    const hill1 = `M-12 ${h + 12}V${n(h - 28)}C${n(w * 0.08)} ${n(h - 38)} ${n(w * 0.2)} ${n(h - 34)} ${n(w * 0.33)} ${n(h - 26)}C${n(w * 0.45)} ${n(h - 19)} ${n(w * 0.56)} ${n(h - 23)} ${n(w * 0.66)} ${n(h - 30)}C${n(w * 0.78)} ${n(h - 39)} ${n(w * 0.9)} ${n(h - 36)} ${n(w + 12)} ${n(h - 26)}V${h + 12}Z`;
    const hill2 = `M-12 ${h + 12}V${n(h - 16)}C${n(w * 0.1)} ${n(h - 24)} ${n(w * 0.25)} ${n(h - 19)} ${n(w * 0.4)} ${n(h - 12)}C${n(w * 0.55)} ${n(h - 5)} ${n(w * 0.7)} ${n(h - 13)} ${n(w * 0.85)} ${n(h - 18)}C${n(w * 0.93)} ${n(h - 21)} ${n(w * 1.0)} ${n(h - 19)} ${n(w + 12)} ${n(h - 16)}V${h + 12}Z`;
    const stars = [[18, 22], [31, 14], [44, 30], [W(w, 0.78), 18], [W(w, 0.9), 30], [W(w, 0.66), 12], [24, 40]]
      .map(([x, y]) => `<circle cx="${n(x)}" cy="${n(y)}" r=".4" fill="${IVORY}" opacity=".75"/>`)
      .join('');
    const bg = svg(
      ctx,
      `${cover(ctx, NAVY)}${rays(cx, cy)}
<circle cx="${n(cx)}" cy="${n(cy)}" r="30" fill="none" stroke="${SUN}" stroke-width=".2" opacity=".55"/>
<circle cx="${n(cx)}" cy="${n(cy)}" r="26" fill="none" stroke="${SUN}" stroke-width=".4" opacity=".8"/>
<circle cx="${n(cx)}" cy="${n(cy)}" r="21" fill="${SUN}"/>
<path d="${hill1}" fill="#1a5668"/><path d="${hill2}" fill="#0a2230"/>
${stars}${bird(n(w * 0.2), n(h * 0.52), 1.1)}${bird(n(w * 0.27), n(h * 0.47))}${bird(n(w * 0.78), n(h * 0.55), 0.9)}
${g.use}`,
      g.def,
    );
    return { bg, fg: svg(ctx, frame(ctx, IVORY)) };
  },

  back(ctx) {
    const g = grain(ctx, { id: 'gb', rgb: '0.45 0.38 0.25', gain: 1.2, bias: -0.55, opacity: 0.16 });
    return svg(ctx, `${cover(ctx, PAPER)}${g.use}${frame(ctx, '#123142')}`, g.def);
  },

  css: `
.theme-letterpress{background:${NAVY};color:${IVORY};font-family:"IM Fell English","Iowan Old Style",Georgia,"Noto Naskh Arabic","Noto Sans Hebrew","Noto Serif JP",serif}
.theme-letterpress.front .f-text{left:12mm;right:12mm;top:11.5mm;height:50mm;display:flex;flex-direction:column;align-items:center;text-align:center}
.theme-letterpress .f-greeting{font:600 2.9mm/1 "Josefin Sans","Helvetica Neue",Arial,sans-serif;letter-spacing:.46em;text-indent:.46em;text-transform:uppercase;color:${SUN};margin-bottom:2mm}
.theme-letterpress .f-headline{width:100%;height:23mm;display:flex;align-items:center;justify-content:center;font-family:"Abril Fatface","Playfair Display",Georgia,serif;font-size:calc(var(--s,1)*22mm);line-height:1;color:${IVORY};text-shadow:.5mm .55mm 0 ${CORAL}}
.theme-letterpress .f-headline .fit-in{text-align:center;line-height:.98}
.theme-letterpress .f-place{margin-top:2mm;font-style:italic;font-size:4.2mm;line-height:1.1;letter-spacing:.05em;color:${IVORY}}
.theme-letterpress.front .f-place::before,.theme-letterpress.front .f-place::after{content:"\\2726";display:inline-block;font-style:normal;font-size:.62em;color:${SUN};vertical-align:.18em;margin:0 .9em}
.theme-letterpress.has-image .f-text{left:15mm;right:15mm;top:auto;bottom:13mm;height:auto;padding:3.4mm 5mm 3.6mm;background:${IVORY};color:${NAVY};box-shadow:0 0 0 .3mm ${IVORY},0 0 0 .8mm ${NAVY},0 0 0 1.1mm ${IVORY}}
.theme-letterpress.has-image .f-greeting{color:#a76a0c;margin-bottom:1.2mm;font-size:2.4mm}
.theme-letterpress.has-image .f-headline{height:11mm;font-size:calc(var(--s,1)*10.5mm);color:${NAVY};text-shadow:none}
.theme-letterpress.has-image .f-place{margin-top:1.2mm;color:${NAVY};font-size:3.6mm}
.theme-letterpress.has-image .f-place::before,.theme-letterpress.has-image .f-place::after{content:"\\2726";font-style:normal;font-size:.62em;color:#a76a0c;margin:0 .8em;vertical-align:.18em}
.theme-letterpress.back{background:${PAPER};color:#123142;--rule:rgba(18,49,66,.55);font-family:"IM Fell English","Iowan Old Style",Georgia,"Noto Naskh Arabic","Noto Sans Hebrew","Noto Serif JP",serif}
.theme-letterpress.back .panel{--pad:10mm;--side:50mm;--gut:5.5mm;--lh:7.2mm}
.theme-letterpress.back .b-msg{font-size:calc(var(--s,1)*3.9mm);line-height:1.42}
.theme-letterpress.back .b-div{border-left:.32mm solid #123142}
.theme-letterpress.back .b-div::after{content:"";position:absolute;left:-1.5mm;top:50%;width:3mm;height:3mm;margin-top:-1.5mm;background:${PAPER};border:.32mm solid #123142;transform:rotate(45deg)}
.theme-letterpress.back .stamp{border:.7mm double #123142;color:#123142;font:600 calc(var(--s,1)*1.9mm)/1.35 "Josefin Sans","Helvetica Neue",Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase}
.theme-letterpress.back .addr{font-size:calc(var(--s,1)*4mm);font-style:italic;color:#123142}
.theme-letterpress.back .addr p{font-size:4mm}
.theme-letterpress.back .addr .fit-in{font-size:calc(var(--s,1)*4mm)}
.theme-letterpress.back .b-cap{font:600 calc(var(--s,1)*1.85mm)/4mm "Josefin Sans","Helvetica Neue",Arial,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#b04a33}
`,
};

function W(w, f) {
  return w * f;
}
