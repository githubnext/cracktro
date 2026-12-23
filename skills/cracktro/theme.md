---
keywords: theme, skin design, band overrides, palette, styling
---

# Cracktro theme (skin) design

Read `SKILL.md` and `brand.md` first. Overlay band `THEME`s (`mechanics-styling.md`,
"Themes, sound and audio isolation"). Treat everything as public (`content-rules.md`).

Compare the brief's `skins` [addons](addons.md) with shipped skins; discover
them yourself for standalone work. Apply and verify the chosen recipe via
`theme-design.md`. Never replace a skin implicitly.

| You need | Load |
|---|---|
| Use, list, extend or add a shipped skin ("Built-in skins", starter skin list, `CracktroDeck.skins.github`, `academic`, `business` for PM and sales decks, `dracula` for coding demos with "Dracula slide templates" `codeTour`/`device`/`frame`, "GitHub slide templates" `mona`/`floatingMona`) | [theme-skins.md](theme-skins.md) |
| Design a new skin ("Steps", "Example", "Verify"): band fields, chrome tokens, loader, skin `css`, typography, sound, the contrast-check command, favicon | [theme-design.md](theme-design.md) |
| Extract a skin seed from a landing page or local artwork (`brand.mjs --image`), or prepare a WOFF2 font (`fonts.mjs --text`) | [Sample a product palette](brand.md#sample-a-product-palette), [Subset a local font](brand.md#subset-a-local-font) |
| "Light decks and colour schemes" (`scheme`, derived light bands, `autoLight`) or "Dark color-vision themes" | [theme-schemes.md](theme-schemes.md) |

Rules for every skin:

- **Data only:** one `SKINS` entry in `deck.js` (gh-aw: `docs/public/cracktro/deck.js`,
  grep `const SKINS = `) → `CracktroDeck.create({ skins, skin, type, tokens })`.
- No skin-specific logic in `runtime.js` or slides. New control → runtime data,
  preserve existing look by default, type in `runtime.d.ts`, document here.
- Outside gh-aw → substitute `deck` and `slides` from `.github/cracktro.md`
  (first run: `setup.md`).
