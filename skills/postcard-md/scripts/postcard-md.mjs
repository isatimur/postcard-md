#!/usr/bin/env node
// postcard-md engine. Zero runtime dependencies. Node 20 or newer.
// The engine lives inside the skill folder, so a skill installed on its own
// (skills.sh or the plugin) carries the whole CLI.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate } from './lib/validate.mjs';
import { renderPostcard, renderPreview } from './lib/render.mjs';
import { resolveImage } from './lib/image.mjs';
import { planLayout } from './lib/layout.mjs';
import { SIZES, SIZE_IDS, DEFAULT_SIZE, SHEET_PAPERS, SHEET_PAPER_IDS, SHEET_COUNTS, MAX_BLEED, DEFAULT_BLEED } from './lib/papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from './themes/index.mjs';

export const VERSION = '0.1.0';

const HELP = `postcard-md ${VERSION}: a short JSON file to print-ready postcards

Usage:
  postcard-md validate <card.json>
  postcard-md render   <card.json> [--theme <id>] [--size a6|us4x6] [--bleed [mm]] [--marks]
                       [--sheet 2|4] [--sheet-paper a4|letter|a3|tabloid] [--out card.html]
  postcard-md preview  <card.json> [--themes a,b,c] [--size a6|us4x6] [--out previews.html]
  postcard-md pdf      <card.html> [--out card.pdf]      (needs Playwright)
  postcard-md themes   [--json]
  postcard-md help | --version

Output is one HTML file: page 1 is the front and page 2 is the back.
Themes: ${THEME_IDS.join(', ')} (default ${DEFAULT_THEME})
Sizes:  ${SIZE_IDS.join(', ')} (default ${DEFAULT_SIZE}); ${SIZE_IDS.map((s) => `${s} = ${SIZES[s].note}`).join(', ')}
Print options:
  --bleed [mm]      Extend the artwork past the trim edge. Default ${DEFAULT_BLEED} mm when no value is given.
  --marks           Draw crop marks at every card corner.
  --sheet 2|4       Put 2 or 4 copies on one sheet for a home printer.
  --sheet-paper     Sheet paper: ${SHEET_PAPER_IDS.join(', ')}. Default: a4 or letter for 2-up, a3 or tabloid for 4-up.
  --no-webfonts     Do not link Google Fonts; use local fonts only.

Exit codes: 0 ok, 1 invalid input or failed command, 2 usage error.
`;

const FLAGS = new Set(['help', 'version', 'no-webfonts', 'json', 'marks']);

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') out.help = true;
    else if (a === '-v') out.version = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq === -1 ? a.slice(2) : a.slice(2, eq);
      if (eq !== -1) out[key] = a.slice(eq + 1);
      else if (!FLAGS.has(key) && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

class UsageError extends Error {}

function readDoc(file) {
  if (!file) throw new UsageError('Missing the postcard JSON file.');
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new Error(`cannot read ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
  }
  try {
    return JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  } catch (e) {
    throw new Error(`${file} is not valid JSON: ${e.message}`);
  }
}

/** Validate and print warnings; throw with every error listed. */
function checked(file) {
  const doc = readDoc(file);
  const { errors, warnings } = validate(doc);
  if (!errors.length && doc.front.image) {
    try {
      resolveImage(doc.front.image, path.dirname(path.resolve(file)));
    } catch (e) {
      errors.push(e.message);
    }
  }
  for (const w of warnings) process.stderr.write(`warning: ${w}\n`);
  if (errors.length) {
    throw new Error(`${file}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }
  return doc;
}

function write(out, content) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, content);
}

/** The output path next to the input: card.json -> card.html. */
const nextTo = (file, suffix) => path.join(path.dirname(file), path.basename(file).replace(/\.json$/i, '') + suffix);

function option(value, allowed, name) {
  if (value === undefined) return undefined;
  if (value === true || !allowed.includes(value)) throw new UsageError(`--${name} needs one of: ${allowed.join(', ')}`);
  return value;
}

/** --bleed alone means the default; --bleed 5 or --bleed=5 sets millimetres. */
function bleedOption(value) {
  if (value === undefined) return 0;
  if (value === true) return DEFAULT_BLEED;
  const mm = Number(value);
  if (!Number.isFinite(mm) || mm < 0 || mm > MAX_BLEED) throw new UsageError(`--bleed needs a number of millimetres from 0 to ${MAX_BLEED}, such as --bleed 3`);
  return mm;
}

function sheetOption(value) {
  if (value === undefined) return 1;
  const n = Number(value);
  if (!SHEET_COUNTS.includes(n)) throw new UsageError(`--sheet needs one of: ${SHEET_COUNTS.slice(1).join(', ')}`);
  return n;
}

export async function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const [cmd, file] = args._;
  if (args.version || cmd === 'version') return void process.stdout.write(`${VERSION}\n`);
  if (!cmd || args.help || cmd === 'help') return void process.stdout.write(HELP);
  const webfonts = !args['no-webfonts'];
  switch (cmd) {
    case 'validate': {
      checked(file);
      process.stdout.write(`ok: ${file} is valid\n`);
      return;
    }
    case 'render': {
      const bleed = bleedOption(args.bleed);
      const sheet = sheetOption(args.sheet);
      const sheetPaper = option(args['sheet-paper'], SHEET_PAPER_IDS, 'sheet-paper');
      const themeOpt = option(args.theme, THEME_IDS, 'theme');
      const sizeOpt = option(args.size, SIZE_IDS, 'size');
      const doc = checked(file);
      const theme = themeOpt || doc.theme || DEFAULT_THEME;
      const size = sizeOpt || doc.size || DEFAULT_SIZE;
      const marks = Boolean(args.marks);
      let layout;
      try {
        layout = planLayout({ size, bleed, marks, sheet, sheetPaper });
      } catch (e) {
        throw new Error(e.message);
      }
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '.html');
      const html = renderPostcard(doc, { theme, size, bleed, marks, sheet, sheetPaper, webfonts, baseDir: path.dirname(path.resolve(file)) });
      write(out, html);
      const extras = [bleed ? `${bleed} mm bleed` : '', marks ? 'crop marks' : '', sheet > 1 ? `${sheet}-up on ${SHEET_PAPERS[layout.paper].label} (${layout.orientation})` : '']
        .filter(Boolean)
        .join(', ');
      process.stdout.write(`wrote ${out}: theme ${theme}, ${SIZES[size].label}, 2 pages (front, back)${extras ? `, ${extras}` : ''}\n`);
      return;
    }
    case 'preview': {
      const themes = typeof args.themes === 'string' ? args.themes.split(',').map((s) => s.trim()).filter(Boolean) : THEME_IDS;
      for (const t of themes) option(t, THEME_IDS, 'themes');
      const sizeOpt = option(args.size, SIZE_IDS, 'size');
      const doc = checked(file);
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-previews.html');
      write(out, renderPreview(doc, { themes, size: sizeOpt, webfonts, baseDir: path.dirname(path.resolve(file)) }));
      process.stdout.write(`wrote ${out}: ${themes.length} theme preview${themes.length === 1 ? '' : 's'} (${themes.join(', ')})\n`);
      return;
    }
    case 'pdf': {
      if (!file) throw new UsageError('Missing the HTML file.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file`);
      const { htmlToPdf } = await import('./lib/pdf.mjs');
      const out = typeof args.out === 'string' ? args.out : file.replace(/\.html?$/i, '') + '.pdf';
      const { pages } = await htmlToPdf(file, out);
      process.stdout.write(`wrote ${out}: ${pages} page${pages === 1 ? '' : 's'}\n`);
      return;
    }
    case 'themes': {
      if (args.json) {
        const list = THEME_IDS.map((id) => ({ id, label: THEMES[id].label, mood: THEMES[id].mood }));
        process.stdout.write(JSON.stringify(list, null, 2) + '\n');
      } else {
        for (const id of THEME_IDS) process.stdout.write(`${id.padEnd(12)} ${THEMES[id].label}: ${THEMES[id].mood}\n`);
      }
      return;
    }
    default:
      throw new UsageError(`Unknown command "${cmd}".`);
  }
}

/** Run the CLI and turn errors into exit codes. */
export async function main(argv) {
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE') process.exit(0);
    throw e;
  });
  try {
    await run(argv);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`${e.message}\n\n${HELP}`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`error: ${e.message}\n`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
