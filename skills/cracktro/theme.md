# Cracktro theme (skin) design

Router for skins, colour schemes and color-vision themes. Load `SKILL.md` and `brand.md` first; `mechanics-styling.md`
("Themes, sound and audio isolation") describes the band `THEME`s that skins overlay. Everything is public (`content-rules.md`).

Before choosing a look, compare relevant `skins` [addons](addons.md) from the brief with shipped
skins. For standalone theme work, sniff them yourself. Apply a selected recipe through
`theme-design.md`, including its verification steps; never replace an existing skin implicitly.

| You need | Load |
|---|---|
| Use, list, extend or add a shipped skin ("Built-in skins", starter skin list, `CracktroDeck.skins.github`, `academic`, `business` for PM and sales decks, `dracula` for coding demos with "Dracula slide templates" `codeTour`/`device`/`frame`, "GitHub slide templates" `mona`/`floatingMona`) | [theme-skins.md](theme-skins.md) |
| Design a new skin ("Steps", "Example", "Verify"): band fields, chrome tokens, loader, skin `css`, typography, sound, the contrast-check command, favicon | [theme-design.md](theme-design.md) |
| Extract a skin seed from a landing page or local artwork (`brand.mjs --image`), or prepare a WOFF2 font (`fonts.mjs --text`) | [Sample a product palette](brand.md#sample-a-product-palette), [Subset a local font](brand.md#subset-a-local-font) |
| "Light decks and colour schemes" (`scheme`, derived light bands, `autoLight`) or "Dark color-vision themes" | [theme-schemes.md](theme-schemes.md) |

Rules for every skin:

- Skin styling is **data only**: one entry in `SKINS` in the deck's `deck.js` (gh-aw: `docs/public/cracktro/deck.js`,
  grep `const SKINS = `), passed to `CracktroDeck.create({ skins, skin, type, tokens })`.
- Never add skin-specific styling logic to `runtime.js` or slide code. A look that needs a new knob gets it in the
  runtime as data, with a default that keeps today's look, typed in `runtime.d.ts` and documented in these files.
- Paths in these files are gh-aw's deck layout; in another repository read `.github/cracktro.md` (first run:
  `setup.md`) and substitute its `deck` and `slides`.
