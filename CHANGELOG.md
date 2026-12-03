# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-03

First release.

### Added

- Agent skill `postcard-md` for Claude Code, Cursor, Codex and other agents. The skill asks for missing details, writes a JSON file, validates it, shows three theme previews and renders the pages.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `pdf` and `themes`.
- One HTML file per postcard: page 1 is the front, page 2 is the back. Sizes A6 and US 4×6 in.
- A front from a full-bleed picture (file path, https address or data URI) or from typographic artwork. A back with a message area, an address block, a stamp box and a caption.
- Print options: bleed, crop marks, and 2-up or 4-up sheets for A4, US Letter, A3 and Tabloid, with mirrored backs.
- Five themes: `letterpress`, `swiss`, `botanical`, `riso` and `gallery`.
- Right-to-left pages for Arabic, Hebrew, Persian and Urdu. All user text is escaped.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/postcard-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/postcard-md/releases/tag/v0.1.0
