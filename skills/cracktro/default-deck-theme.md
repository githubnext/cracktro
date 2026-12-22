# Default deck phase 5: branded theme and favicon

Load as the Theme designer ([default-deck.md](default-deck.md) §Theme designer; its §Rules apply). Inputs:
`context.md`, `brand.json`, `.cracktro-work/brand/`. Writes `.cracktro-work/theme.md`, the skin, band
`THEME`s, tokens, loader colours and `<deck>/favicon.svg`. Skin mechanics: `brand.md`, `theme.md`.

The starter's `night` look (green accents over a square grid on a green-black canvas, GitHub green hero
ramp) is GitHub's own identity: a neutral fallback, never the answer for another product. Research before
choosing any colour.

## Theme designer

Use the approved thesis, band arcs, topic and audience as design inputs alongside the research below.
The coordinator passes any known conference or presentation setting too; choose a skin direction
that fits that room without imitating conference branding or weakening the repository's own identity
rules. The storytelling stage 5 skin choice is a direction, not a substitute for this brand and
contrast review.

1. **Identity sources.** Beyond phase 1: view the landing page and docs site (not just their CSS); run
   `node <skill-dir>/refresh/brand.mjs` on every product page that differs from the landing page (docs,
   playground, blog); the owner's avatar (`gh api "users/<owner>" --jq .avatar_url`); favicons and
   `manifest.json` theme colours; brand, press or style-guide pages and their rules; release banners and
   talks or videos the README links. Download into `.cracktro-work/brand/` and view each image.
2. **Palette.** Hero hue from the guidelines, else the logo, else the sniffed primary, else the visual motifs
   (`context.md`), in that order. Build one ramp of it for `accent`, `--ui-accent`, the title gradient and
   `pal` glows, and a canvas `base` tinted toward it (a very dark shade of the hero hue, or of its complement
   when the logo sits on that). Note each hex's origin. Monochrome brand: take the hue from the logo's
   background, the docs' link colour or the domain motif; never fall back to green.
3. **Background.** Choose `pattern`, `cell`, `ang`, `glow`, `drift` and `blend` from the graphical style and
   motifs: structured or infrastructure `grid`; data or science `dots`; security or compliance `cross`;
   writing or docs `lines`; calm or minimal `none`. Angle and `cell` echo the motif (diagonal for motion,
   wide cells for calm, dense for precision). `grid` at the starter's cell must be justified.
4. **Distinctness.** Against the starter `night` look and any other decks the coordinator names, the first
   skin differs in canvas hue, accent hue and at least one of `pattern`, `cell` or `ang`. A GitHub-owned
   product with a green identity may keep green but still needs its own pattern, glows and type.
5. **Moodboard.** `.cracktro-work/theme.md` (at most 20 lines): sources with links, hero hue and ramp with each
   hex's origin, canvas, pattern and motion choices with reasons, fonts and licences, guideline rules
   followed, the favicon's mark, colours and sources, and what was rejected (e.g. "green grid: starter
   default, not the brand"). Return it inline to the coordinator.
6. **Favicon**: see [Favicon](#favicon).

## Skin

One skin from the research, first in `SKINS`, named after the product.

- `skin.base` and `skin.pal` set the dark canvas and glows; `skin.uiAccent` the chrome `--ui-accent` and
  title gradient hue; band accents come from `skin.accents`, matched to the semantic hues (`brand.md`).
  Never red against green for opposing states.
- The brand tints the deck; it does not replace the rules: neutral text, one chrome accent, vivid illustration, no product
  mascots, no product logo or mark unless its guidelines permit it ([phase 1
  Logos](default-deck-context.md#visual-identity)). Follow the recorded graphical style and guidelines.
- Fonts: a sniffed family only when OFL or similarly licensed and shipped with its licence under the deck's
  `fonts/`; otherwise Mona Sans and Monaspace.
- Keep a neutral fallback skin (the starter's) second in `SKINS` for projectors and print.
- Title, intro and finale bands carry the hero hue, not the starter's green; other bands take one accent hue
  each, from the brand ramp where it fits, semantic hues where colour carries meaning. Titles `#f0f6fc` or a
  single-hue gradient of the hero hue.
- The skin's `dark` layer sets the pattern for every band unless a band's meaning calls for its own (e.g.
  `cross` on a security band).
- Light deck only when the author chose `scheme: "light"`: brand in the skin's `light` layer (pale `base`,
  light `pal`, dark `accent[2]`), titles `#1f2328`, the light palette (`brand.md`; `theme.md` Light decks and
  colour schemes). `scheme: "auto"`: brand in `dark`; check the derived light mode and add `light`,
  `lightThemes` or `lightTokens` where it misses the brand.
- Check contrast with the `theme.md` command.
- Verify per `theme.md` Verify: capture the title slide, one dark band and one light band in the new skin,
  view them beside a starter capture; redo the palette or pattern when they read as the same deck.
- Commit the skin and themes; reply with the moodboard and the captures' locations.

## Favicon

Always ship a themed `<deck>/favicon.svg` from the same research. When refreshing a social card,
simplify its distinctive motif for the tab icon. Keep the starter's play badge only for Cracktro itself.

- Sources, in order: favicons on the landing page and docs site (`<link rel="icon">`, `apple-touch-icon`,
  `manifest.json` `icons` and `theme_color`), the README logo, the owner's avatar, the social preview.
- Guidelines permit it (phase 1 Logos): redraw a simplified version of the product's mark. Otherwise: an
  original glyph from the domain motif or the product's initial in the deck's display font; never a
  third-party mark.
- Rounded square filled with the skin's canvas `base`, glyph in the hero hue (light deck: pale `base`, dark
  `accent[2]`); glyph contrast at least 3:1 against the fill; legible at 16 × 16.
- Hand-written SVG with a `viewBox`; no scripts, external references, embedded rasters or fonts (convert
  letters to paths); under 2 KB.
- `index.html` and `og.html` link it with `<link rel="icon" href="./favicon.svg" type="image/svg+xml">` (add
  it when missing). Unless `thumbnailGeneration: off`, match `og.html` to the skin and title artwork, then
  [render and wire the social card](setup-layout.md#favicon-and-social-card) before handoff.
