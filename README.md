# postcard-md

[![CI](https://github.com/isatimur/postcard-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/postcard-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/postcard-md)](https://github.com/isatimur/postcard-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-0d2038)](https://isatimur.github.io/postcard-md/)

Turn a short JSON file into print-ready postcards, front and back.

![A travel postcard in the letterpress theme: Greetings from Saltmarsh Bay over a mustard sun](site/shots/letterpress-front.jpg)

postcard-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/postcard-md/

## What it does

- Turns a small JSON file into one HTML file: page 1 is the front, page 2 is the back.
- Fits A6 (148 × 105 mm) and US 4×6 in. The front is a full-bleed picture or a typographic design. The back has a message area, an address block, a stamp box and a caption.
- Adds bleed and crop marks, or puts 2 or 4 copies on one sheet for a home printer.
- Ships five themes, each with its own type and artwork.
- Escapes all user text, and sets right-to-left pages for Arabic, Hebrew, Persian and Urdu.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/postcard-md
/plugin install postcard-md@postcard-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/postcard-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/postcard-md render card.json --bleed --marks
```

## Ask your agent

> Make a thank-you postcard for my candle shop, Fernbrook Candles. Say thanks for the first order and tell them how to burn the candle.

The skill will:

1. Ask for the details it does not have yet.
2. Write a small JSON file next to your notes.
3. Validate it and fix every problem it finds.
4. Show your card in three themes, so you can pick one.
5. Render the pages and open them for you to print.

The skill never invents dates, prices or names.

## Themes

| | |
| --- | --- |
| ![Letterpress theme](site/shots/letterpress-front.jpg) **letterpress**: vintage travel print | ![Swiss theme](site/shots/swiss-front.jpg) **swiss**: modernist grid and one red disc |
| ![Botanical theme](site/shots/botanical-front.jpg) **botanical**: watercolour feel in CSS | ![Riso theme](site/shots/riso-front.jpg) **riso**: bold two-ink duotone |
| ![Gallery theme](site/shots/gallery-front.jpg) **gallery**: minimal, a museum label | |

More in [skills/postcard-md/references/themes.md](skills/postcard-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/postcard-md.mjs <command>`.

```text
postcard-md validate <card.json>
postcard-md render   <card.json> [--theme <id>] [--size a6|us4x6] [--bleed [mm]] [--marks]
                     [--sheet 2|4] [--sheet-paper a4|letter|a3|tabloid] [--out card.html]
postcard-md preview  <card.json> [--themes a,b,c] [--out previews.html]
postcard-md pdf      <card.html> [--out card.pdf]    # only when Playwright is installed
postcard-md themes
```

A 4-up sheet of A6 cards needs A3, and of 4×6 cards needs Tabloid. A 2-up sheet fits A4 and US Letter. The input format is in [skills/postcard-md/references/schema.md](skills/postcard-md/references/schema.md) and [schema/postcard-md.schema.json](schema/postcard-md.schema.json). The examples in [examples/](examples/) are fictional.

## Develop

```bash
npm test             # engine, XSS, CLI and repo tests (node --test, no dependencies)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x size x print mode prints on two pages (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
