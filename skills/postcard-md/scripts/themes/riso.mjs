// Riso: a two-ink risograph print. Fluorescent pink and cobalt blue on
// off-white paper, halftone dots, slight misregistration, paper-speckle dropout.

import { n, svg, cover, grain } from './art.mjs';

const PAPER = '#f4f1ea';
const PINK = '#ff4fa3';
const BLUE = '#1d44d8';

/** A halftone disc: dots grow toward one side, like a printed gradient. */
function halftone(cx, cy, r, { pitch = 1.7, angle = 15, fx = -0.6, fy = 0.6, color = BLUE, max = 0.95 }) {
  const dots = [];
  const a = (angle * Math.PI) / 180;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const span = Math.ceil((r * 2) / pitch);
  for (let i = -span; i <= span; i++) {
    for (let j = -span; j <= span; j++) {
      const x = cx + (i * ca - j * sa) * pitch;
      const y = cy + (i * sa + j * ca) * pitch;
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      if (d > r - 0.4) continue;
      // tone is 1 at the heavy side of the disc and 0 at the light side
      const t = Math.min(1, Math.max(0, 0.5 + (dx * fx + dy * fy) / (2 * r * Math.hypot(fx, fy))));
      const rad = (pitch / 2) * max * Math.pow(t, 0.8) * 1.25;
      if (rad > 0.12) dots.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(Math.min(rad, pitch * 0.62))}"/>`);
    }
  }
  return `<g fill="${color}">${dots.join('')}</g>`;
}

function wave(y0, w, amp, len, phase = 0) {
  let d = `M-12 ${n(y0)}`;
  for (let x = -12; x <= w + 12; x += 1.5) d += `L${n(x)} ${n(y0 + amp * Math.sin(((x + phase) / len) * 2 * Math.PI))}`;
  return d;
}

export default {
  id: 'riso',
  label: 'Risograph duotone',
  mood: 'Two bold inks, halftone sun, misregistered type and a speckled paper.',
  fonts: ['Bowlby+One', 'Bricolage+Grotesque:wght@400;500;700', 'Space+Mono:wght@400;700'],

  front(ctx) {
    const { w, h } = ctx;
    const g = grain(ctx, { id: 'gr', rgb: '0.96 0.945 0.92', gain: 2.2, bias: -1.12, freq: 0.8, seed: 3, opacity: 0.95 });
    const sx = w * 0.79;
    const sy = h * 0.36;
    const waves = [0, 1, 2, 3]
      .map((i) => `<path d="${wave(h * 0.855 + i * 4.6, w, 1.5, 14 + i, i * 3)}" fill="none" stroke="${BLUE}" stroke-width="2.3"/>`)
      .join('');
    const pinkWaves = [0, 1, 2, 3]
      .map((i) => `<path d="${wave(h * 0.855 + i * 4.6 + 2.3, w, 1.5, 14 + i, i * 3 + 4)}" fill="none" stroke="${PINK}" stroke-width="1.6"/>`)
      .join('');
    const bg = svg(
      ctx,
      `${cover(ctx, PAPER)}
<g style="mix-blend-mode:multiply">
<circle cx="${n(sx + 1.4)}" cy="${n(sy + 1.2)}" r="${n(h * 0.285)}" fill="${PINK}"/>
${halftone(sx - 1, sy - 0.6, h * 0.285, { color: BLUE })}
${pinkWaves}${waves}
</g>
${g.use}`,
      g.def,
    );
    return { bg, fg: '' };
  },

  back(ctx) {
    const { w, h } = ctx;
    const g = grain(ctx, { id: 'gb', rgb: '0.96 0.945 0.92', gain: 2.2, bias: -1.16, freq: 0.8, seed: 5, opacity: 0.9 });
    return svg(
      ctx,
      `${cover(ctx, PAPER)}<g style="mix-blend-mode:multiply">
<rect x="-12" y="-12" width="16" height="${n(h + 24)}" fill="${PINK}"/>
<rect x="${n(w - 3.2)}" y="-12" width="15.2" height="${n(h + 24)}" fill="${BLUE}" opacity=".92"/>
${halftone(w * 0.8, h * 0.45, 11,{ color: PINK, pitch: 1.4, fx: 0.7, fy: -0.7, max: 1 })}
</g>${g.use}`,
      g.def,
    );
  },

  css: `
.theme-riso{background:${PAPER};color:${BLUE};font-family:"Bricolage Grotesque","Helvetica Neue",Arial,"Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP",sans-serif}
.theme-riso.front .f-text{left:9mm;right:9mm;top:9mm;bottom:23mm;display:flex;flex-direction:column;align-items:flex-start}
.theme-riso .f-greeting{display:inline-block;background:${BLUE};color:${PAPER};font:700 2.9mm/1 "Space Mono",ui-monospace,Menlo,monospace;letter-spacing:.08em;text-transform:uppercase;padding:1.3mm 2.4mm 1.1mm;transform:rotate(-2deg);transform-origin:left bottom}
.theme-riso .f-headline{margin-top:auto;width:100%;height:37mm;display:flex;align-items:flex-end;font-family:"Bowlby One","Arial Black",Impact,"Noto Sans Arabic","Noto Sans JP",sans-serif;font-size:calc(var(--s,1)*17.5mm);line-height:.98;text-transform:uppercase;color:${BLUE};text-shadow:.8mm .7mm 0 ${PINK};letter-spacing:-.01em}
.theme-riso .f-headline .fit-in{text-align:start}
.theme-riso .f-place{margin-top:3mm;font:700 3mm/1.2 "Space Mono",ui-monospace,Menlo,monospace;letter-spacing:.05em;text-transform:uppercase;color:${BLUE}}
.theme-riso.has-image{background:${BLUE};isolation:isolate}
.theme-riso.has-image .f-img{filter:grayscale(1) contrast(1.15) brightness(1.05);mix-blend-mode:screen;opacity:.96}
.theme-riso.has-image::before{content:"";position:absolute;inset:0;background:${BLUE}}
.theme-riso.has-image::after{content:"";position:absolute;inset:0;background:${PINK};mix-blend-mode:multiply;opacity:.92;z-index:1}
.theme-riso.has-image .f-img{z-index:0}
.theme-riso.has-image .panel{z-index:2}
.theme-riso.has-image .f-text{left:9mm;right:auto;max-width:92mm;top:auto;bottom:9mm;height:auto;padding:3.4mm 4.6mm 3.8mm;background:${PAPER};color:${BLUE};box-shadow:1.2mm 1.2mm 0 ${BLUE}}
.theme-riso.has-image .f-greeting{background:${PINK};color:${BLUE};transform:none;padding:.8mm 1.8mm .6mm;font-size:2.3mm}
.theme-riso.has-image .f-headline{height:11mm;margin-top:2mm;font-size:calc(var(--s,1)*9.5mm);text-shadow:.45mm .4mm 0 ${PINK}}
.theme-riso.has-image .f-place{margin-top:2mm;font-size:2.4mm}
.theme-riso.back{background:${PAPER};color:${BLUE};--rule:${BLUE}}
.theme-riso.back .panel{--pad:11mm;--side:48mm;--gut:5.5mm;--lh:7mm}
.theme-riso.back .b-msg{font-size:calc(var(--s,1)*3.6mm);line-height:1.45;font-weight:500}
.theme-riso.back .b-div{border-left:.5mm solid ${BLUE}}
.theme-riso.back .stamp{border:.55mm solid ${BLUE};background:rgba(255,79,163,.28);color:${BLUE};font:700 calc(var(--s,1)*1.8mm)/1.35 "Space Mono",ui-monospace,Menlo,monospace;letter-spacing:.05em;text-transform:uppercase;transform:rotate(2.5deg)}
.theme-riso.back .addr p{font-size:calc(var(--s,1)*3.6mm);font-weight:700}
.theme-riso.back .b-cap{font:700 calc(var(--s,1)*1.9mm)/4mm "Space Mono",ui-monospace,Menlo,monospace;letter-spacing:.06em;text-transform:uppercase}
`,
};
