// Gallery: a minimal exhibition card. A white wall, one large quiet serif,
// a museum-label mono, one thin circle and one dot. Space does the work.

import { n, svg, cover } from './art.mjs';

const WALL = '#fcfcfa';
const INK = '#161616';
const GREY = '#8a8a85';

export default {
  id: 'gallery',
  label: 'Minimal gallery',
  mood: 'A white wall, a large quiet serif, a museum label. Space does the work.',
  fonts: ['Instrument+Serif:ital@0;1', 'Schibsted+Grotesk:wght@400;500;600', 'DM+Mono:wght@400;500'],

  front(ctx) {
    const { w, h } = ctx;
    const cx = w * 0.78;
    const cy = h * 0.31;
    const r = h * 0.27;
    const a = (-138 * Math.PI) / 180;
    const bg = svg(
      ctx,
      `${cover(ctx, WALL)}
<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="none" stroke="${INK}" stroke-width=".22"/>
<circle cx="${n(cx + r * Math.cos(a))}" cy="${n(cy + r * Math.sin(a))}" r="2.2" fill="${INK}"/>`,
    );
    return { bg, fg: '' };
  },

  back(ctx) {
    return svg(ctx, cover(ctx, WALL));
  },

  css: `
.theme-gallery{background:${WALL};color:${INK};font-family:"Schibsted Grotesk","Helvetica Neue",Arial,"Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP",sans-serif}
.theme-gallery.front .f-text{left:12mm;right:12mm;top:12mm;bottom:12mm;display:flex;flex-direction:column}
.theme-gallery .f-greeting{font:400 2.4mm/1.4 "DM Mono",ui-monospace,Menlo,monospace;letter-spacing:.16em;text-transform:uppercase;color:${GREY}}
.theme-gallery .f-headline{margin-top:auto;width:84%;height:42mm;display:flex;align-items:flex-end;font-family:"Instrument Serif","Iowan Old Style",Georgia,"Noto Naskh Arabic","Noto Serif JP",serif;font-size:calc(var(--s,1)*20mm);line-height:.98;letter-spacing:-.01em;color:${INK}}
.theme-gallery .f-headline .fit-in{text-align:start}
.theme-gallery .f-place{margin-top:4mm;font:400 2.4mm/1.4 "DM Mono",ui-monospace,Menlo,monospace;letter-spacing:.16em;text-transform:uppercase;color:${INK}}
.theme-gallery.has-image .f-text{left:9mm;right:auto;top:auto;bottom:9mm;width:62mm;height:auto;padding:4.2mm 4.6mm 4.4mm;background:${WALL};color:${INK}}
.theme-gallery.has-image .f-headline{width:100%;height:auto;margin-top:2mm;font-size:calc(var(--s,1)*7.6mm);line-height:1.02}
.theme-gallery.has-image .f-place{margin-top:2.6mm;font-size:2mm;color:${GREY}}
.theme-gallery.back{background:${WALL};color:${INK};--rule:#c9c9c3;font-family:"Schibsted Grotesk","Helvetica Neue",Arial,"Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP",sans-serif}
.theme-gallery.back .panel{--pad:10mm;--side:50mm;--gut:6mm;--lh:7.4mm}
.theme-gallery.back .b-msg{font-size:calc(var(--s,1)*3.35mm);line-height:1.55;font-weight:400}
.theme-gallery.back .b-div{border-left:.18mm solid ${INK}}
.theme-gallery.back .stamp{border:.22mm solid ${INK};color:${GREY};font:400 calc(var(--s,1)*1.8mm)/1.45 "DM Mono",ui-monospace,Menlo,monospace;letter-spacing:.12em;text-transform:uppercase}
.theme-gallery.back .addr p{font-family:"Instrument Serif","Iowan Old Style",Georgia,serif;font-size:calc(var(--s,1)*4.6mm);font-style:italic}
.theme-gallery.back .b-cap{font:400 calc(var(--s,1)*1.8mm)/4mm "DM Mono",ui-monospace,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;color:${GREY}}
`,
};
