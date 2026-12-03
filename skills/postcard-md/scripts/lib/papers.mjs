// Card sizes and sheet papers, in millimetres. Cards are landscape.

export const SIZES = {
  a6: { w: 148, h: 105, label: 'A6', note: '148 × 105 mm' },
  us4x6: { w: 152.4, h: 101.6, label: 'US 4×6 in', note: '6 × 4 in' },
};
export const SIZE_IDS = Object.keys(SIZES);
export const DEFAULT_SIZE = 'a6';

// Sheet papers, portrait.
export const SHEET_PAPERS = {
  a4: { w: 210, h: 297, label: 'A4' },
  letter: { w: 215.9, h: 279.4, label: 'US Letter' },
  a3: { w: 297, h: 420, label: 'A3' },
  tabloid: { w: 279.4, h: 431.8, label: 'Tabloid (11 × 17 in)' },
};
export const SHEET_PAPER_IDS = Object.keys(SHEET_PAPERS);

/** The sheet paper that suits a card size and a sheet count. */
export function defaultSheetPaper(size, sheet) {
  const metric = size === 'a6';
  if (sheet >= 4) return metric ? 'a3' : 'tabloid';
  return metric ? 'a4' : 'letter';
}

export const SHEET_COUNTS = [1, 2, 4];
export const MAX_BLEED = 6;
export const DEFAULT_BLEED = 3;
