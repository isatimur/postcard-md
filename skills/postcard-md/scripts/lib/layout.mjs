// Page geometry: one card per page, or 2 or 4 cards on a home-printer sheet.
// All numbers are millimetres. Pure functions, no I/O.

import { SIZES, SHEET_PAPERS, defaultSheetPaper } from './papers.mjs';

export const MARK_LEN = 4; // length of one crop mark
const MIN_EDGE = 6; // most home printers cannot print closer to the paper edge

/** Distance from the trim edge to the start of a crop mark. It clears the bleed. */
export const markOffset = (bleed) => Math.max(bleed, 1) + 1;

/**
 * Plan the pages.
 * Returns { pageW, pageH, orientation, cols, rows, slots, backSlots, bleed, marks, paper }.
 * slots hold the top-left corner of each card's trim box on the front page.
 * backSlots mirror the front left to right, so the back lands behind the front
 * when the sheet is turned like a page of a book.
 */
export function planLayout({ size, bleed = 0, marks = false, sheet = 1, sheetPaper }) {
  const card = SIZES[size];
  if (!card) throw new Error(`unknown size "${size}"`);
  const { w, h } = card;
  const off = markOffset(bleed);
  if (sheet === 1) {
    const m = marks ? off + MARK_LEN + 1 : bleed;
    return finish({ pageW: w + 2 * m, pageH: h + 2 * m, orientation: 'card', cols: 1, rows: 1, xs: [m], ys: [m], w, h, bleed, marks });
  }
  const paperId = sheetPaper || defaultSheetPaper(size, sheet);
  const paper = SHEET_PAPERS[paperId];
  if (!paper) throw new Error(`unknown sheet paper "${paperId}"`);
  const edge = Math.max(MIN_EDGE, marks ? off + MARK_LEN + 1 : bleed);
  const gap = marks ? 2 * (off + MARK_LEN) + 2 : Math.max(3, 2 * bleed + 2);
  const tries = sheet === 2 ? [['portrait', 1, 2], ['landscape', 2, 1]] : [['portrait', 2, 2], ['landscape', 2, 2]];
  for (const [orientation, cols, rows] of tries) {
    const pageW = orientation === 'portrait' ? paper.w : paper.h;
    const pageH = orientation === 'portrait' ? paper.h : paper.w;
    const needW = cols * w + (cols - 1) * gap + 2 * edge;
    const needH = rows * h + (rows - 1) * gap + 2 * edge;
    if (needW > pageW + 1e-9 || needH > pageH + 1e-9) continue;
    const x0 = (pageW - (cols * w + (cols - 1) * gap)) / 2;
    const y0 = (pageH - (rows * h + (rows - 1) * gap)) / 2;
    const xs = Array.from({ length: cols }, (_, i) => x0 + i * (w + gap));
    const ys = Array.from({ length: rows }, (_, i) => y0 + i * (h + gap));
    return finish({ pageW, pageH, orientation, cols, rows, xs, ys, w, h, bleed, marks, paper: paperId });
  }
  const need = sheet === 4 ? (size === 'a6' ? 'a3' : 'tabloid') : null;
  throw new Error(
    `${sheet} ${card.label} cards do not fit on ${paper.label}` +
      (marks || bleed ? ' with that bleed and those crop marks' : '') +
      (need ? `. Use --sheet-paper ${need}, or use --sheet 2 on ${size === 'a6' ? 'A4' : 'US Letter'}.` : '. Use a larger --sheet-paper or turn off --marks.'),
  );
}

function finish({ pageW, pageH, orientation, cols, rows, xs, ys, w, h, bleed, marks, paper }) {
  const slots = ys.flatMap((y) => xs.map((x) => ({ x, y })));
  const backSlots = slots.map(({ x, y }) => ({ x: round(pageW - x - w), y }));
  return { pageW: round(pageW), pageH: round(pageH), orientation, cols, rows, w, h, bleed, marks, paper, slots: slots.map(r2), backSlots };
}

const round = (n) => Math.round(n * 1000) / 1000;
const r2 = ({ x, y }) => ({ x: round(x), y: round(y) });

/** SVG markup (mm units) for crop marks at every card corner. */
export function cropMarksSvg(layout, slots) {
  const { pageW, pageH, w, h, bleed } = layout;
  const off = markOffset(bleed);
  const lines = [];
  for (const { x, y } of slots) {
    for (const cx of [x, x + w]) {
      for (const cy of [y, y + h]) {
        const sx = cx === x ? -1 : 1;
        const sy = cy === y ? -1 : 1;
        lines.push(`M${round(cx + sx * off)} ${round(cy)}H${round(cx + sx * (off + MARK_LEN))}`);
        lines.push(`M${round(cx)} ${round(cy + sy * off)}V${round(cy + sy * (off + MARK_LEN))}`);
      }
    }
  }
  return `<svg class="marks" width="${pageW}mm" height="${pageH}mm" viewBox="0 0 ${pageW} ${pageH}" aria-hidden="true"><path d="${lines.join('')}" fill="none" stroke="#000" stroke-width=".15"/></svg>`;
}
