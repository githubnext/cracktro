# Asset generator (GitHub brand assets)

The `asset-generator` MCP server (`asset-generator-mcp`) renders GitHub brand assets from official templates. It is an optional authoring tool, never a build or playback dependency.

**Before any discovery, including deferred search, catalog calls, companion media
and edits:** check `.github/cracktro.md` and the current request. Use `imageGeneration`
for slides and companion assets, `thumbnailGeneration` for social thumbnails.
`off` for that purpose or a user opt-out stops here, even for templates. Reuse permitted existing local
assets or compose a native slide. Otherwise follow the [image generation
preflight](image-generation.md) first. Official templates are distinct from
general image synthesis; never use a general model to imitate GitHub artwork.

## GitHub skin slide playbook

**Generate once per visual, not per slide or colour scheme.** The theme designer checks the catalog once and records approved assets, deck-relative paths, template and theme IDs, formats and usage limits in the theme brief. Pass only relevant entries to each slide author, and make sure the files exist in the child's checkout, not just the coordinator's worktree.

1. **Check the deck.** Only for slides targeting the `github` skin ([built-in skins](theme-skins.md#built-in-skins)). Read `.github/cracktro.md` and [content rules](content-rules.md). If the host disallows new images, keep the native slide. Never change the deck's skin or relax its asset policy. If approved local art fits, skip to step 5.
2. **Check the MCP.** Search session tools (including deferred) for `asset-generator`. If the brief lacks a verified template, call `list_templates` and confirm it returns templates; if the catalog is saved to a file, search it rather than loading it whole. Load the creator's schema before calling it. If tools are missing, access fails or the catalog is empty, report the blocker, link [Setup](#setup) and continue with the skin's native typography and tokens. Never auto-install or imitate brand art.
3. **Choose one visual job.** `list_themes` gives categories; match the subject: `general`, `copilot` (AI), `security`. Public, approved inputs only.
   - **Title or section opener:** try `create_wallpaper` with `{"pillar":"general","format":"desktop"}`. Omitting `theme` picks a random design (may include a mascot); check it against host policy. `images[0]` gives `url`, `dimensions` and `theme`; pass that `theme` to repeat the design. Keep live copy beside the artwork, not over it.
   - **Product demo:** check the screenshot at 100% for legibility and private data. Call `create_dither_patterns`, then immediately `create_full_screen_product_shot` with the absolute screenshot path as `image`. For General use `general-dither-patterns-1` (white); reserve `general-dither-patterns-2` (green) for enterprise topics. Choose a frame matching the UI (e.g. `general-product-landscape-5-dark-1` for dark UI). Download each `images[0].url` separately and inspect the PNGs (results can omit `dimensions`; a 1920×1080 capture produced a 2400×1363 frame and a 2400×1260 pattern). Never stretch the frame to the pattern or use the pattern alone.
4. **Bundle locally.** Save only selected images under the host's permitted asset directory (e.g. `<deck>/assets/brand/intro.png`) with stable deck-relative URLs, never MCP result links or machine paths. Record theme ID and format for regeneration. Content must stay accessible without the decoration; describe product screenshots in slide text.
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

6. **Preview.** Open `?skin=github` in light and dark; for captures run `verify/shoot.mjs` with `--theme light` and `--theme dark` in separate `--out` directories and check the effective `data-skin`/`data-scheme` on `<html>`. Press `T` to switch skins. Verify contrast, cropping, readable UI, no missing files, no leftover branding or empty panel in the fallback. Try CSS before regenerating. Child sessions hand preview paths to the coordinator; the coordinator or solo author shows the rendered slide to the user before committing artwork.

## Setup

Internal to GitHub (`github/asset-generator`, needs repo access). Configure per user, never in this repo's `.github/mcp.json` or `.vscode/mcp.json` (contributors without access would get a broken server).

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
