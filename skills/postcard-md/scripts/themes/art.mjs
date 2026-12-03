// Small helpers shared by the theme artwork. Art is SVG in millimetres:
// the viewBox starts at the trim corner, so (0,0) is the top-left of the card,
// and shapes may run past the edge to fill the bleed.

export const n = (v) => Math.round(v * 100) / 100;

/** Wrap artwork in an SVG that fills the face, bleed included. */
export function svg(ctx, inner, defs = '') {
  const { w, h, b } = ctx;
  return `<svg class="art" viewBox="${n(-b)} ${n(-b)} ${n(w + 2 * b)} ${n(h + 2 * b)}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${defs ? `<defs>${defs}</defs>` : ''}${inner}</svg>`;
}

/** A rectangle that covers the whole face with generous bleed. */
export const cover = (ctx, fill, extra = '') => `<rect x="-12" y="-12" width="${n(ctx.w + 24)}" height="${n(ctx.h + 24)}" fill="${fill}"${extra}/>`;

/** A small deterministic random generator, so the artwork never changes between runs. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Paper grain: a speckle overlay. Returns { def, use } for a full-face rect. */
export function grain(ctx, { id, rgb = '0.96 0.92 0.85', gain = 1.4, bias = -0.62, freq = 1.1, seed = 7, opacity = 0.4 }) {
  const [r, g, b] = rgb.split(' ');
  return {
    def: `<filter id="${id}${ctx.uid}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="${seed}"/><feColorMatrix type="matrix" values="0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} ${gain} 0 0 0 ${bias}"/></filter>`,
    use: `<rect x="-12" y="-12" width="${n(ctx.w + 24)}" height="${n(ctx.h + 24)}" filter="url(#${id}${ctx.uid})" opacity="${opacity}"/>`,
  };
}
