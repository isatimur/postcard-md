// Botanical: a watercolour-feel card made in pure SVG and CSS. Wobbly washes,
// pooled edges, soft paper. Upright italic serif, quiet spaced capitals.

import { n, svg, cover, rng, grain } from './art.mjs';

const PAPER = '#f6f7ef';
const FOREST = '#1f3d2f';
const GREENS = ['#5f9a78', '#7fb08f', '#3f7a5c', '#9cc6a3', '#b9d49f', '#4d8f7a'];
const BLUSH = ['#eba5a0', '#f0bcb2', '#d98d9a'];
const OCHRE = '#e6b862';

function leaf(len, wid) {
  return `M0 0C${n(len * 0.22)} ${n(-wid)} ${n(len * 0.72)} ${n(-wid * 0.85)} ${n(len)} 0C${n(len * 0.72)} ${n(wid * 0.85)} ${n(len * 0.22)} ${n(wid)} 0 0Z`;
}

/** A leafy branch: a curved stem with leaves on both sides and a tip leaf. */
function branch(r, { x0, y0, cx, cy, x1, y1, count, len, flowers = 0 }) {
  const pt = (t) => {
    const u = 1 - t;
    return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1];
  };
  const tangent = (t) => {
    const u = 1 - t;
    return Math.atan2(2 * u * (cy - y0) + 2 * t * (y1 - cy), 2 * u * (cx - x0) + 2 * t * (x1 - cx));
  };
  let out = `<path d="M${n(x0)} ${n(y0)}Q${n(cx)} ${n(cy)} ${n(x1)} ${n(y1)}" fill="none" stroke="#4d7a5e" stroke-width=".7" stroke-linecap="round" opacity=".8"/>`;
  for (let i = 0; i < count; i++) {
    const t = 0.16 + (0.84 * i) / count;
    const [x, y] = pt(t);
    const a = tangent(t);
    const side = i % 2 === 0 ? 1 : -1;
    const rot = a + side * (0.7 + r() * 0.35);
    const l = len * (0.78 + r() * 0.4) * (1 - t * 0.22);
    const color = GREENS[Math.floor(r() * GREENS.length)];
    out += `<g transform="translate(${n(x)} ${n(y)}) rotate(${n((rot * 180) / Math.PI)})"><path d="${leaf(l, l * 0.3)}" fill="${color}" fill-opacity=".62" stroke="${color}" stroke-opacity=".7" stroke-width=".5"/><path d="M0 0L${n(l * 0.9)} 0" stroke="#2f5d46" stroke-width=".22" opacity=".5"/></g>`;
  }
  const [tx, ty] = pt(1);
  const ta = tangent(1);
  out += `<g transform="translate(${n(tx)} ${n(ty)}) rotate(${n((ta * 180) / Math.PI)})"><path d="${leaf(len * 0.9, len * 0.27)}" fill="#7fb08f" fill-opacity=".62" stroke="#3f7a5c" stroke-opacity=".7" stroke-width=".5"/></g>`;
  for (let k = 0; k < flowers; k++) {
    const [fx, fy] = pt(0.45 + 0.4 * (k / Math.max(1, flowers)));
    const c = BLUSH[k % BLUSH.length];
    const fr = 3.4 + r() * 1.4;
    const petals = Array.from({ length: 5 }, (_, j) => {
      const a = (j / 5) * 2 * Math.PI + r() * 0.3;
      return `<circle cx="${n(fx + Math.cos(a) * fr * 0.62)}" cy="${n(fy + Math.sin(a) * fr * 0.62)}" r="${n(fr * 0.62)}" fill="${c}" fill-opacity=".62" stroke="${c}" stroke-opacity=".6" stroke-width=".4"/>`;
    }).join('');
    out += `${petals}<circle cx="${n(fx)}" cy="${n(fy)}" r="${n(fr * 0.26)}" fill="${OCHRE}" fill-opacity=".9"/>`;
  }
  return out;
}

const WASH_FILTER = (id) => `<filter id="wc${id}" x="-15%" y="-15%" width="130%" height="130%"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="4" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="0.22"/></filter><filter id="bl${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>`;

export default {
  id: 'botanical',
  label: 'Botanical watercolour',
  mood: 'Soft watercolour leaves and blossom, an italic serif, a hushed palette.',
  fonts: ['Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500;1,600', 'Jost:wght@400;500'],

  front(ctx) {
    const { w, h, uid } = ctx;
    const r = rng(11);
    const g = grain(ctx, { id: 'gp', rgb: '0.55 0.5 0.4', gain: 1.5, bias: -0.7, freq: 0.9, seed: 2, opacity: 0.16 });
    const art = `${cover(ctx, PAPER)}
<g filter="url(#bl${uid})"><circle cx="${n(w * 0.2)}" cy="${n(h * 0.85)}" r="22" fill="#f2d6cf" opacity=".6"/><circle cx="${n(w * 0.86)}" cy="${n(h * 0.15)}" r="24" fill="#d5e6d0" opacity=".75"/><circle cx="${n(w * 0.8)}" cy="${n(h * 0.92)}" r="16" fill="#f6e3b8" opacity=".55"/></g>
<g filter="url(#wc${uid})" style="mix-blend-mode:multiply">
${branch(r, { x0: -8, y0: h + 6, cx: 12, cy: h * 0.86, x1: w * 0.25, y1: h * 0.58, count: 9, len: 15, flowers: 2 })}
${branch(r, { x0: w + 8, y0: -6, cx: w - 12, cy: h * 0.18, x1: w * 0.78, y1: h * 0.44, count: 9, len: 15, flowers: 2 })}
${branch(r, { x0: w + 8, y0: h + 4, cx: w - 6, cy: h - 3, x1: w * 0.84, y1: h * 0.8, count: 5, len: 11, flowers: 1 })}
${branch(r, { x0: -8, y0: -4, cx: 6, cy: 6, x1: 22, y1: 4, count: 4, len: 9 })}
</g>${g.use}`;
    return { bg: svg(ctx, art, WASH_FILTER(uid) + g.def), fg: '' };
  },

  back(ctx) {
    const { w, h, uid } = ctx;
    const r = rng(23);
    const g = grain(ctx, { id: 'gq', rgb: '0.55 0.5 0.4', gain: 1.5, bias: -0.7, freq: 0.9, seed: 9, opacity: 0.14 });
    const art = `${cover(ctx, PAPER)}
<g filter="url(#bl${uid})"><circle cx="${n(w * 0.78)}" cy="${n(h * 0.52)}" r="16" fill="#dbe8d3" opacity=".7"/></g>
<g filter="url(#wc${uid})" style="mix-blend-mode:multiply">
${branch(r, { x0: w - 7, y0: h * 0.66, cx: w - 26, cy: h * 0.62, x1: w * 0.66, y1: h * 0.42, count: 6, len: 9.5, flowers: 1 })}
</g>${g.use}`;
    return svg(ctx, art, WASH_FILTER(uid) + g.def);
  },

  css: `
.theme-botanical{background:${PAPER};color:${FOREST};font-family:"Cormorant Garamond","Iowan Old Style",Georgia,"Noto Naskh Arabic","Noto Sans Hebrew","Noto Serif JP",serif}
.theme-botanical.front .f-text{left:20mm;right:20mm;top:20mm;bottom:20mm;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.theme-botanical .f-greeting{font:500 2.8mm/1 "Jost","Helvetica Neue",Arial,sans-serif;letter-spacing:.4em;text-indent:.4em;text-transform:uppercase;color:#4d7a5e;margin-bottom:2.4mm}
.theme-botanical .f-headline{width:100%;height:23mm;display:flex;align-items:center;justify-content:center;font-family:"Cormorant Garamond","Iowan Old Style",Georgia,serif;font-style:italic;font-weight:500;font-size:calc(var(--s,1)*21mm);line-height:.95;color:${FOREST}}
.theme-botanical .f-headline .fit-in{text-align:center}
.theme-botanical .f-place{margin-top:2.4mm;display:flex;align-items:center;gap:3mm;font:500 2.8mm/1 "Jost","Helvetica Neue",Arial,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:#4d7a5e}
.theme-botanical.front .f-place::before,.theme-botanical.front .f-place::after{content:"";width:9mm;height:.22mm;background:#4d7a5e;opacity:.7}
.theme-botanical.has-image .f-text{left:10mm;right:auto;top:auto;bottom:10mm;max-width:96mm;height:auto;align-items:flex-start;text-align:start;padding:4mm 6mm 4.4mm;background:${PAPER};border-radius:1.2mm;box-shadow:0 0 0 .3mm rgba(63,122,92,.55),0 0 0 1.4mm ${PAPER}}
.theme-botanical.has-image .f-headline{height:12mm;justify-content:flex-start;font-size:calc(var(--s,1)*11mm)}
.theme-botanical.has-image .f-headline .fit-in{text-align:start}
.theme-botanical.has-image .f-greeting{margin-bottom:1.2mm;font-size:2.3mm}
.theme-botanical.has-image .f-place{margin-top:1.6mm;font-size:2.3mm}
.theme-botanical.has-image .f-place::before{display:none}
.theme-botanical.back{background:${PAPER};color:${FOREST};--rule:rgba(77,122,94,.55)}
.theme-botanical.back .panel{--pad:9mm;--side:50mm;--gut:5.5mm;--lh:7.2mm}
.theme-botanical.back .b-msg{font-size:calc(var(--s,1)*4.2mm);line-height:1.34;font-weight:500}
.theme-botanical.back .b-div{border-left:.25mm solid rgba(77,122,94,.65)}
.theme-botanical.back .stamp{border:.4mm dotted #4d7a5e;border-radius:1.2mm;color:#4d7a5e;font:500 calc(var(--s,1)*1.9mm)/1.4 "Jost","Helvetica Neue",Arial,sans-serif;letter-spacing:.2em;text-transform:uppercase;background:rgba(255,255,255,.4)}
.theme-botanical.back .addr p{font-size:calc(var(--s,1)*4.4mm);font-style:italic;font-weight:500}
.theme-botanical.back .b-cap{font:500 calc(var(--s,1)*1.85mm)/4mm "Jost","Helvetica Neue",Arial,sans-serif;letter-spacing:.22em;text-transform:uppercase;color:#4d7a5e}
`,
};
