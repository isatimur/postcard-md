# Postcard JSON

One postcard is one JSON object. The JSON Schema is in [../schema.json](../schema.json).

## Top level

| Field | Required | Type | What it holds |
| --- | --- | --- | --- |
| `front` | yes | object | The front of the card. |
| `back` | no | object | The back of the card. Leave it out for a blank back. |
| `theme` | no | `letterpress`, `swiss`, `botanical`, `riso` or `gallery` | Default `letterpress`. See [themes.md](themes.md). |
| `size` | no | `a6` or `us4x6` | Default `a6` (148 × 105 mm). `us4x6` is 6 × 4 in. Both are landscape. |
| `lang` | no | language tag | Default `en`. `ar`, `he`, `fa` and `ur` set the page right to left. |
| `$schema` | no | URL | Lets editors check the file. |

## `front`

| Field | Required | Limit | What it holds |
| --- | --- | --- | --- |
| `headline` | yes | 48 characters | The big words, such as a place name. |
| `greeting` | no | 40 characters | A small line above it, such as "Greetings from". |
| `place` | no | 60 characters | A small line below it. |
| `image` | no | | A full-bleed picture: a file path next to the JSON, an `https://` address, or a `data:image` URI. PNG, JPEG, WebP, GIF or SVG. Up to 15 MB for a file. Leave it out for a typographic front. |
| `focus` | no | `"50% 30%"` | The part of the picture to keep when it is cropped. |

A local picture is embedded in the HTML, so the output stays one file. An `https://` picture needs a network when you open or print the file.

## `back`

| Field | Limit | What it holds |
| --- | --- | --- |
| `message` | 700 characters | The printed message. A blank line starts a paragraph. Leave it out for ruled writing lines. |
| `address` | 6 lines of 40 characters | Address lines. Leave it out for four blank ruled lines. |
| `stamp` | 30 characters | The words in the stamp box. Default "Place stamp here". |
| `caption` | 90 characters | A small line at the foot of the message area. |

Any other field is an error. All text is escaped: HTML in the text shows as text and never runs. Over 480 characters, `validate` warns: the message shrinks to fit.

## Print options (CLI flags)

| Flag | What it does |
| --- | --- |
| `--bleed [mm]` | Runs the art past the cut. 3 mm when no value is given. Up to 6 mm. |
| `--marks` | Draws crop marks at every card corner. |
| `--sheet 2` or `--sheet 4` | Puts 2 or 4 copies on one sheet. The backs are mirrored to line up when you flip the sheet. |
| `--sheet-paper` | `a4`, `letter`, `a3` or `tabloid`. Default: A4 or Letter for 2-up, A3 or Tabloid for 4-up. |

## Example

```json
{
  "theme": "botanical",
  "size": "us4x6",
  "front": { "greeting": "With thanks from", "headline": "Fernbrook Candles", "place": "Made by hand" },
  "back": {
    "message": "Thank you for your first order.\n\nLet it burn for an hour the first time.",
    "stamp": "Stamp",
    "caption": "Fernbrook Candles · example.com"
  }
}
```
