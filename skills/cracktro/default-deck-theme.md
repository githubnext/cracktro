---
keywords: default deck, phase 5, branded theme, skin, favicon
---

# Default deck phase 5: branded theme and favicon

Theme designer ([default-deck.md](default-deck.md) §Rules):
`context.md`, `brand.json`, `.cracktro-work/brand/` → `.cracktro-work/theme.md`, skin, band
`THEME`s, tokens, loader colours and `<deck>/favicon.svg`. Skin mechanics: `brand.md`, `theme.md`.

Research before choosing colours. If neither branding nor topic points to a distinct look,
use the [project-name fallback](theme-skins.md#choosing-a-skin) as the palette source.

## Theme designer

Fit the stage 5 direction to the approved thesis, arcs, topic, audience and supplied setting.
Never imitate conference branding or skip repository identity and contrast checks.

1. **Identity sources.** View landing page and docs, not CSS alone. Run
   `node <skill-dir>/refresh/brand.mjs` on distinct product pages (docs, playground, blog).
   Inspect owner avatar (`gh api "users/<owner>" --jq .avatar_url`), favicons, `manifest.json`
   colours, brand/press/style rules, release banners, README talks/videos.
   Download to `.cracktro-work/brand/`; view each image.
2. **Palette.** Hero hue priority: guidelines → logo → sniffed primary → `context.md` motifs.
   Monochrome: logo background, docs links or domain motif, never default green. Use one ramp for
   `accent`, `--ui-accent`, title gradient and `pal` glows. Tint `base` very dark in that hue or
   the logo's complementary background. Source every hex. The drawing controls
   use `--cr-drawing-ink`, separate from a deck's `--ink` text colour.
3. **Background.** Derive `pattern`, `cell`, `ang`, `glow`, `drift`, `blend` from motifs.
   Infrastructure → `grid`; science/data → `dots`; security/compliance → `cross`; writing/docs →
   `lines`; minimal → `none`. Motion → diagonal; calm → wide; precision → dense.
   Justify starter-sized `grid`.
4. **Distinctness.** First skin vs `night` and named decks: change canvas hue, accent hue and
   ≥1 of `pattern`, `cell`, `ang`. GitHub-owned green brands may keep green with distinct pattern,
   glows and type.
5. **Moodboard.** Return `.cracktro-work/theme.md` inline (≤20 lines): linked sources, hero ramp
   and hex origins, canvas/pattern/motion rationale, fonts/licences, applied guidelines,
   favicon mark/colours/sources, rejections (e.g. "green grid: starter default, not the brand").
6. **Favicon**: see [Favicon](#favicon).

## Skin

- `SKINS`: researched product-named skin first, neutral starter fallback second (projectors/print).
- `skin.base` → dark canvas; `skin.pal` → glows; `skin.uiAccent` → chrome `--ui-accent` and
  title gradient; `skin.accents` → semantic band hues (`brand.md`). Never oppose red/green.
- Follow recorded style/guidelines. Neutral text, one chrome accent, vivid illustration.
  No product mascots. Marks require [permission](default-deck-context.md#visual-identity).
- Sniffed fonts → require OFL or equivalent and licence under `fonts/`; else Mona Sans and Monaspace.
- Title/intro/finale → hero hue. Other bands → one brand or semantic accent each.
  Titles `#f0f6fc` or single-hue hero gradient.
- Default pattern from `dark`; override for meaning only (security → `cross`).
- Explicit `scheme: "light"` only → `light` layer (pale `base`, light `pal`, dark `accent[2]`),
  titles `#1f2328`, light palette (`brand.md`; `theme.md` Light decks and colour schemes).
  `scheme: "auto"` → brand in `dark`; check derived light. Correct via `light`, `lightThemes` or `lightTokens`.
- Run `theme.md` contrast command. Per §Verify compare title, dark band and light band captures
  beside starter. Too similar → redo palette or pattern.
- Commit skin/themes; return moodboard and capture paths.

## Favicon

Ship branded `<deck>/favicon.svg`. Social refresh → simplify card motif for tab.
Starter play badge only for Cracktro.

- Sources, in order: favicons on the landing page and docs site (`<link rel="icon">`, `apple-touch-icon`,
  `manifest.json` `icons` and `theme_color`), the README logo, the owner's avatar, the social preview.
- Phase 1 Logos permit → simplify product mark. Else original domain glyph or product initial in
  display font. Never third-party mark.
- Rounded square `base`, hero-hue glyph (light: pale `base`, dark `accent[2]`); ≥3:1 contrast,
  legible at 16 × 16.
- Hand-written SVG with a `viewBox`; no scripts, external references, embedded rasters or fonts (convert
  letters to paths); under 2 KB.
- Ensure `index.html` and `og.html` contain `<link rel="icon" href="./favicon.svg" type="image/svg+xml">`.
  Unless `thumbnailGeneration: off`, match `og.html` to skin/title art; [render and wire card](setup-layout.md#favicon-and-social-card) before handoff.
