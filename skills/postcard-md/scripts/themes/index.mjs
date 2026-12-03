// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.

import letterpress from './letterpress.mjs';
import swiss from './swiss.mjs';
import botanical from './botanical.mjs';
import riso from './riso.mjs';
import gallery from './gallery.mjs';

export const THEMES = Object.fromEntries([letterpress, swiss, botanical, riso, gallery].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'letterpress';
