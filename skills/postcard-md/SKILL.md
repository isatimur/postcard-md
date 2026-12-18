---
name: postcard-md
description: Turn a short JSON file into print-ready postcards, front and back, as one HTML file (page 1 front, page 2 back) in A6 or US 4x6, with optional bleed, crop marks and 2-up or 4-up sheets for a home printer. Use when the user wants a postcard, a greeting or thank-you card, a save-the-date, an art print card or a holiday card.
license: MIT
metadata:
  author: isatimur
  version: "0.1.0"
  homepage: https://isatimur.github.io/postcard-md/
  repository: https://github.com/isatimur/postcard-md
---

# postcard-md

Turn the user's idea into one postcard: a front (a picture or big type) and a back (message, address block, stamp box, caption). The output is one HTML file with two pages. The user prints it, or saves it as PDF.

## Run the engine

The engine is one zero-dependency Node script in this skill's folder. It needs Node 20 or newer.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/postcard-md.mjs" help
```

If `${CLAUDE_SKILL_DIR}` is empty in your agent, use the folder that holds this SKILL.md: `node "<skill-folder>/scripts/postcard-md.mjs" help`. Keep the quotes; the command works in bash and zsh. In a clone of the repository, `node cli/postcard-md.mjs` runs the same engine.

Below, `ENGINE` stands for the full path to `scripts/postcard-md.mjs`.

## Rules

- **Never invent facts.** Use only the names, dates, places, prices and addresses the user gives. Ask for what is missing. Use `example.com` and fictional numbers in demos.
- **Keep the user's words.** Fix spelling. Do not add claims, slogans or quotes.
- **Keep the user's files.** Do not overwrite or delete their notes, pictures or JSON.
- Write the card in the user's language. Set `lang` so Arabic, Hebrew, Persian and Urdu read right to left.

## Workflow

### 1. Collect the details

Ask in one message for what you do not have yet:

- Front: the headline (such as a place name), an optional greeting above it, an optional line below, and a picture if they have one.
- Back: the message (or none, for ruled writing lines), the address lines (or none, for blank lines), and a short caption.
- Size: A6 or US 4×6. Default A6. Ask how they will print: at home (sheets), or at a print shop (bleed and crop marks).

If the user says "no questions", take the defaults: theme `letterpress`, size `a6`, a typographic front, blank address lines, no bleed. Say which defaults you took.

### 2. Write the JSON

Write `postcard.json` next to the user's notes. Every field is in [references/schema.md](references/schema.md). A picture is a file path next to the JSON, an `https://` address, or a data URI.

```json
{
  "theme": "letterpress",
  "size": "a6",
  "front": { "greeting": "Greetings from", "headline": "Saltmarsh Bay", "place": "The Quiet Coast" },
  "back": {
    "message": "Dear Ada,\n\nThe tide goes out for a mile here. Wish you were here.\n\nLove, Jo",
    "address": ["Ms Ada Wren", "14 Larkspur Lane", "Hobbs End"],
    "caption": "Saltmarsh Bay · printed in a small run"
  }
}
```

### 3. Validate

```bash
node "ENGINE" validate postcard.json
```

Fix every error and run it again. Read the warnings too: a long message shrinks to fit.

### 4. Show three themes

Skip this step when the user named a theme. Otherwise pick the three themes that fit the card (see [references/themes.md](references/themes.md)), render them side by side, and ask the user to pick one.

```bash
node "ENGINE" preview postcard.json --themes letterpress,swiss,botanical --out postcard-previews.html
```

Open the file: `open` on macOS, `xdg-open` on Linux, `start` on Windows.

### 5. Render and open

```bash
node "ENGINE" render postcard.json --theme letterpress --out postcard.html
```

Print options go on the same command:

- `--bleed --marks` for a print shop: the art runs 3 mm past the cut and crop marks show where to trim.
- `--sheet 2` for a home printer: two cards on A4 or US Letter. `--sheet 4` puts four on A3 or Tabloid. Use `--sheet-paper` to choose the paper.

Open `postcard.html`. To print: margins "None", "Background graphics" on, scale 100%. Print on both sides and flip like the page of a book: the long edge for portrait sheets, the short edge for landscape sheets.

`node "ENGINE" pdf postcard.html --out postcard.pdf` writes a PDF when Playwright is installed. If it is not, the command says so; tell the user to print from the browser instead.

## Report back

Tell the user the output path, the theme, the size, the print options and any warnings. Keep it short.

## Troubleshooting

- **The text looks small.** The message is long, so it shrank to fit. Cut it.
- **Fonts look plain offline.** Themes load Google Fonts. Without a network they fall back to local fonts. `--no-webfonts` skips the font link on purpose.
- **4 cards do not fit.** A 4-up sheet needs A3 (A6 cards) or Tabloid (4×6 cards). Use `--sheet 2` on A4 or Letter.
- **The back does not line up with the front.** Flip on the right edge: long edge for portrait sheets, short edge for landscape sheets.

## Related skills

When the job grows past postcard-md, suggest the skill that picks it up. These install from the same Artifacts marketplace (`/plugin marketplace add isatimur/artifacts-timurisa`); see https://artifacts.timurisa.com/skill/postcard-md.

- `envelope-md`, when the same address list prints envelopes: `/plugin install envelope-md@artifacts`
- `greetingcard-md`, when the message needs a folded card instead: `/plugin install greetingcard-md@artifacts`
- `map-md`, when the postcard front should be an illustrated map: `/plugin install map-md@artifacts`
