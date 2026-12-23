---
keywords: asset generator, GitHub brand, mascots, companion media, artwork
---

# Asset generator (GitHub brand assets)

Use `asset-generator` MCP (`asset-generator-mcp`) for official GitHub templates only at authoring time.

**Before discovery, deferred search, catalog calls or edits**, check the request and
`.github/cracktro.md`: `imageGeneration` for slides and companion assets,
`thumbnailGeneration` for social thumbnails. If `off` or declined, skip even templates;
reuse permitted local assets or native slides. Otherwise run [preflight](image-generation.md).
Never imitate GitHub artwork with a general model.

## GitHub skin slide playbook

**Generate once per visual.** Check the catalog once. Record approved assets, deck-relative paths, template and theme IDs, formats and limits in the theme brief. Send each author only relevant entries; verify files in the child's checkout.

1. **Deck:** [`github` skin](theme-skins.md#built-in-skins) only. Check `.github/cracktro.md` and [content rules](content-rules.md). Host forbids new images? Stay native. Never change skin or loosen policy. Approved local art fits? Skip to step 5.
2. **MCP:** Search `asset-generator`, including deferred tools. No verified template in brief? Call `list_templates`. Search saved catalogs selectively. Load creator schema before use. Missing tools, denied access or empty catalog: report, link [Setup](#setup), use native typography and tokens. Never auto-install or imitate brand art.
3. **Choose one visual job.** `list_themes` gives categories; match the subject: `general`, `copilot` (AI), `security`. Public, approved inputs only.
   - **Opener:** `create_wallpaper` with `{"pillar":"general","format":"desktop"}`.
     No `theme`: random, possibly mascot. Check host policy. `images[0]`: `url`, `dimensions`,
     `theme`. Reuse returned `theme` for repeats. Text beside art, never over it.
   - **Demo:** inspect screenshot at 100% for privacy and legibility. `create_dither_patterns`,
     immediately `create_full_screen_product_shot` (`image`: absolute screenshot path).
     General: `general-dither-patterns-1` (white). Enterprise only: `general-dither-patterns-2`
     (green). Match UI frame, e.g. `general-product-landscape-5-dark-1`. Download each
     `images[0].url` separately. Inspect PNGs: `dimensions` may be missing; frame and pattern
     may differ. Never stretch frame or use pattern alone.
4. **Bundle locally:** approved directory only, stable deck-relative URLs
   (e.g. `<deck>/assets/brand/intro.png`). No MCP links or machine paths.
   Record theme ID and format. Keep content accessible without decoration.
   Describe product screenshots in slide text.
5. **Scope the artwork to the skin.** In a [managed image deck](image-assets.md)
   register the local file and use `CracktroDeck.image` inside `.intro-art`
   instead of a CSS background. Official deterministic template composition
   alone is not AI generation: verify the underlying artwork and preserve
   any AI provenance. Do not hide the helper or its alt from assistive
   technology while visible. For legacy decorative backgrounds only, give
   an opener a decorative child (`.intro-art`, `aria-hidden="true"`) and
   scope both the extra column and the image so other skins keep the single-column layout:

   ```css
   .intro-art { display: none; }
   html[data-skin="github"] .opener {
     display: grid;
     grid-template-columns: 4fr 5fr;
     align-items: center;
   }
   html[data-skin="github"] .intro-art {
     display: block;
     aspect-ratio: 16 / 9;
     background: url("assets/brand/intro.png") center / contain no-repeat;
   }
   ```

   Light-only artwork: add `[data-scheme="light"]` to both `html` selectors (images don't recolour).

   **Product demo:** put the original (`img.plain`) and framed (`img.framed`) screenshots in one `.demo-shot` figure with equivalent alt text; only the pattern crops. Scope padding and the swap so `T` restores the original without a reload:

   ```css
   .demo-shot { margin: 0; }
   .demo-shot img { display: block; width: 100%; height: auto; }
   .demo-shot .framed { display: none; }
   html[data-skin="github"] .demo-shot {
     padding: 42px;
     background: url("assets/brand/dither.png") center / cover no-repeat;
   }
   html[data-skin="github"] .demo-shot .plain { display: none; }
   html[data-skin="github"] .demo-shot .framed { display: block; }
   ```

6. **Preview:** `?skin=github`, both themes. Run `verify/shoot.mjs` with `--theme light` and `--theme dark`, separate `--out` directories. Check `<html>` `data-skin`/`data-scheme`, contrast, crop, legibility, assets. Switch skins (`T`): no leftover branding or empty panel. Try CSS before regeneration. Children return preview paths. Coordinator/solo author: show rendered slide before committing artwork.

## Setup

GitHub internal: requires `github/asset-generator` access. Configure per user only.
Never use repo `.github/mcp.json` or `.vscode/mcp.json`.

1. Install (Node.js 24+, `gh auth login` first):

   ```bash
   gh release download --repo github/asset-generator --pattern 'asset-generator-mcp.tgz' --clobber
   npm install --global ./asset-generator-mcp.tgz && asset-generator-mcp --version && rm ./asset-generator-mcp.tgz
   ```

   Upgrade by repeating both, then restart the MCP client. If npm downloads fail on a managed machine, use the `npm` skill or the package README.
2. Register, launching the binary directly (not `npx`):
   - Copilot CLI `~/.copilot/mcp-config.json`, under `mcpServers`: `"asset-generator": {"type": "local", "command": "asset-generator-mcp", "tools": ["*"]}`.
   - VS Code user `mcp.json`, under `servers`: `"asset-generator": {"type": "stdio", "command": "asset-generator-mcp"}`.
   - GitHub Copilot app: Local (stdio) server, command `asset-generator-mcp`, no arguments.
3. Auth uses `gh auth token`; `ASSET_GENERATOR_TOKEN` overrides. On 401/403 re-run `gh auth login` with an account that has access. No tools = unreachable server: report it, don't work around it.
4. Check: `asset-generator-*` tools are listed and `list_templates` returns templates.

If tools are missing, say so and point here; never fall back to hand-drawn brand art.

## Companion media

- Respect host restrictions, e.g. gh-aw's `docs/tests/talk.spec.ts` allows only avatars in `docs/public/cracktro/assets/`; keep its `og-image.png` at 1200x630 outside `assets/` and ask before replacing it.
- Promo cards, banners, wallpapers and `.pptx` go to the session `files/` folder or the user, not the repo, unless asked.
- Load schemas from the deferred tools first; never guess arguments. Call `list_templates`, then `list_themes` (`template: "slide-decks"` only for PowerPoint).
- Pillar: `copilot` for agentic/AI, `security` for security, else `general`; match the deck's colour scheme.
- Copy comes from the talk's public text (`slides.md` Summaries); never invent dates, venues, numbers or event facts; ask for missing facts.
- Pass images as local paths. Never upscale blurry screenshots; capture a fresh 1920x1080 `.stage` screenshot instead.
- Show the result to the user (image attachment) before committing anything.

| Need | Tool | Notes |
|---|---|---|
| Open Graph / link card | `create_wallpaper` (`format: wide`, 1200x630) or `create_share_card` | Matches `og-image.png`; `logo: none` or `artwork` |
| Wallpaper / background | `create_wallpaper` | desktop, square, wide, portrait, email 660x284 |
| Hero landscape | `create_landscape` | 2400x1260; layout `offset` or `stacked` |
| Social posts | `create_social_banner` (2560x1440), `create_social_square` (1080x1080/1350), `create_social_portrait` (1080x1920) | One message per card |
| Speaker promo | `create_speaker_card`, `create_speaker_card_big_talk`, `create_speaker_quote` | See people rules |
| Data charts | `create_chart_bar`, `create_chart_line` | 1-3 datasets; dark variant; theme `copilot` or `general`; only measured, public data (`content-rules.md`) |
| Product shots | `create_dither_patterns` then `create_full_screen_product_shot` | Layered; `create_product_landscape` is a flattened last resort |
| PowerPoint companion | `create_slide_deck` | Below |

**PowerPoint (`create_slide_deck`):** `templates` → `preview` → `get`/`inspect` → `patch` → `regenerate` → `finalize`. Slide 1 uses the cover layout. Mirror band order and headings from `slides.md`, Summaries in notes; describe SVG diagrams or attach `.stage` screenshots instead of copying them. Return `presentationUrl`; never commit the `.pptx`.

## People, mascots and brand

- No real people: speaker cards default to GitHub avatars; use placeholders or ask for the speaker's consent and image.
- Mascots follow `content-rules.md`; never generate or redraw them.
- If you sample generated art's colours, map them to the `brand.md` palette; add no new hues.
