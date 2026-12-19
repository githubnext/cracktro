# Asset generator (GitHub brand assets)

The `asset-generator` MCP server (`asset-generator-mcp`) renders GitHub brand assets from official templates. It is an optional authoring tool, never a build or playback dependency.

## GitHub skin slide playbook

**Generate once per visual, not per slide or colour scheme.** For a deck,
the theme designer checks the catalog once and records approved assets,
deck-relative paths, template and theme IDs, formats and usage limits in the theme brief.
Pass only the relevant entries to each slide author. Make sure the files
are available in the child's checkout, not just the coordinator's worktree.

1. **Check the deck.** Use this workflow only for slides targeting the `github`
   skin ([built-in skins](theme-skins.md#built-in-skins)). Read `.github/cracktro.md`
   and [content rules](content-rules.md). If the host disallows new images,
   keep the native slide. Do not change the deck's skin or relax its asset policy.
   If approved local art already fits, skip to step 5.
2. **Check whether MCP is enabled for new art.** Search the current session's
   tools for `asset-generator` (including deferred tools). If the brief lacks
   a verified template for this job, call `list_templates` and
   confirm it returns templates. If the catalog is saved to a file, search
   it for the relevant template rather than loading the whole file. Suggest
   the artwork that fits the slide and load the creator's schema before
   calling it. If tools are missing, access fails or the catalog is empty,
   report the blocker, link to [Setup](#setup) and continue with the skin's
   native typography and tokens. Do not auto-install or imitate brand art.
3. **Choose one visual job.** Use `list_themes` for product categories and
   match the catalog to the subject: `general`, `copilot` for AI or `security`
   for security. Use only public, approved inputs.
   - **Title or section opener:** for a decorative panel, try
     `create_wallpaper` with `{"pillar":"general","format":"desktop"}`.
     Omitting `theme` picks a random compatible design, which may include
     a mascot. Inspect it against the host's policy. The result's `images[0]`
     gives a download `url`, `dimensions` and the selected `theme`; pass that
     ID as `theme` to repeat the design. Keep live copy beside the artwork,
     not over it.
   - **Product demo:** check the original screenshot at 100% for legibility
     and private data. Call `create_dither_patterns` then immediately
     `create_full_screen_product_shot` with the absolute screenshot path as
     `image`. For General, use `general-dither-patterns-1` (white); reserve
     `general-dither-patterns-2` (green) for enterprise topics. Choose the
     frame for the captured UI (e.g. `general-product-landscape-5-dark-1`
     for dark UI). Download each `images[0].url` separately. Inspect the
     PNGs: these results can omit `dimensions`. A 1920×1080 capture produced
     a 2400×1363 frame and a 2400×1260 pattern. Never stretch the frame to
     match the pattern or use the pattern alone.
4. **Bundle locally.** Inspect the output, then save only the selected images
   under the host's permitted deck asset directory, for example
   `<deck>/assets/brand/intro.png`. Use stable deck-relative URLs, not MCP
   result links or machine paths. Reuse the approved file and record its
   theme ID and format for regeneration. Keep content accessible without
   the decoration; describe the product screenshot in the slide's text.
5. **Scope the artwork to the active skin.** For example, in the slide's
   injected CSS, give an opener with live copy a second, decorative child
   (`.intro-art`, `aria-hidden="true"`). Scope the extra column as well as
   the image so other skins get the original single-column layout:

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

   Leave the default layout intact. If artwork only works in light mode,
   add `[data-scheme="light"]` to both `html` selectors. Images do not
   recolour automatically.

   **Product demo:** put the original (`img.plain`) and framed screenshot
   (`img.framed`) in one `.demo-shot` figure with equivalent descriptive
   alt text. Let only the pattern crop. Scope its padding and the image swap
   to the skin so `T` restores the full-width original without a reload:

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

6. **Preview the slide.** Open `?skin=github` in light and dark. For repeatable
   captures, run `verify/shoot.mjs` with `--theme light` and `--theme dark`
   in separate `--out` directories. These set the browser preference; check
   the effective `data-skin` and `data-scheme` on `<html>`. In the live deck,
   press `T` to switch to another registered skin. Verify contrast, cropping,
   readable UI, no missing files and no leftover branding or empty panel in
   the fallback. Try CSS adjustments before generating a different asset.
   In a child session, hand off preview paths to the coordinator rather than
   publishing twice. The coordinator or solo author shows the rendered slide
   to the user before committing the artwork.

## Setup

The server is internal to GitHub (`github/asset-generator`, needs repo access). Configure it per user, never in this repo's `.github/mcp.json` or `.vscode/mcp.json`: contributors without access would get a broken server.

1. Install (Node.js 24+, `gh auth login` first):

   ```bash
   gh release download --repo github/asset-generator --pattern 'asset-generator-mcp.tgz' --clobber
   npm install --global ./asset-generator-mcp.tgz && asset-generator-mcp --version && rm ./asset-generator-mcp.tgz
   ```

   Upgrade by repeating both commands, then restart the MCP client. If npm downloads fail on a managed machine, use the `npm` skill or follow the package README.
2. Register the server, launching the installed binary directly (not through `npx`):
   - Copilot CLI, `~/.copilot/mcp-config.json`: `"asset-generator": {"type": "local", "command": "asset-generator-mcp", "tools": ["*"]}` under `mcpServers`.
   - VS Code, user `mcp.json`: `"asset-generator": {"type": "stdio", "command": "asset-generator-mcp"}` under `servers`.
   - GitHub Copilot app: add a Local (stdio) server, command `asset-generator-mcp`, no arguments.
3. Auth uses `gh auth token` automatically; `ASSET_GENERATOR_TOKEN` overrides it. On 401/403, re-run `gh auth login` with an account that has access; if no tools appear, the server is unreachable: report it, do not work around it.
4. Check: the tool list shows `asset-generator-*` tools and `list_templates` returns templates.

If the tools are missing in a session, say so and point the user to this section; never fall back to hand-drawn brand art.

## Companion media

- Respect host restrictions. For example, gh-aw's `docs/tests/talk.spec.ts` allows only avatars in `docs/public/cracktro/assets/`. Keep its `og-image.png` at 1200x630 outside `assets/` and ask before replacing it.
- Everything else (promo cards, banners, wallpapers, `.pptx`) goes to the session `files/` folder or the user, not the repo, unless the user asks.

## Companion media workflow

1. Search the deferred tools for `asset-generator` to load schemas; never guess arguments.
2. Call `list_templates`, then `list_themes` (use `template: "slide-decks"` only for PowerPoint).
3. Pick the pillar: `copilot` for agentic/AI content, `security` for security, `general` otherwise. Match the deck's colour scheme.
4. Use short copy from the talk's public text (`slides.md` Summaries); never invent dates, venues, numbers or event facts. Ask for missing facts.
5. Pass images as local file paths. Do not upscale blurry screenshots; capture a fresh 1920x1080 `.stage` screenshot from the Preview loop instead.
6. Show the result to the user (publish it as an image attachment) before committing anything.

## Choosing a tool

| Need | Tool | Notes |
|---|---|---|
| Open Graph / link card | `create_wallpaper` (`format: wide`, 1200x630) or `create_share_card` | Matches `og-image.png` size; `logo: none` or `artwork`. |
| Wallpaper / background art | `create_wallpaper` | Formats: desktop, square, wide, portrait, email 660x284. |
| Hero landscape | `create_landscape` | 2400x1260; layout `offset` or `stacked`. |
| Social posts | `create_social_banner` (2560x1440), `create_social_square` (1080x1080/1350), `create_social_portrait` (1080x1920) | One message per card. |
| Speaker promo | `create_speaker_card`, `create_speaker_card_big_talk`, `create_speaker_quote` | See People rule below. |
| Data charts | `create_chart_bar`, `create_chart_line` | 1-3 datasets; dark variant; theme `copilot` or `general`. Only measured, public data (`content-rules.md`). |
| Product shots | `create_dither_patterns` then `create_full_screen_product_shot` | Layered; `create_product_landscape` is a flattened last resort. |
| PowerPoint companion | `create_slide_deck` | See below. |

## PowerPoint companion (`create_slide_deck`)

- Operations: `templates` (pick an official template) → `preview` → `get` / `inspect` → `patch` (edit slides) → `regenerate` → `finalize`.
- Slide 1 must use the cover layout.
- Mirror band order and slide headings from `slides.md`; put Summaries in notes. Do not copy SVG diagrams; describe them or attach `.stage` screenshots.
- Return the `presentationUrl` to the user; do not commit the `.pptx`.

## People, mascots and brand

- No real people: speaker cards default to GitHub avatars; use placeholders or ask the user for the speaker's consent and image.
- Mascots follow SKILL.md People rules; never generate or redraw them.
- Generated art already follows brand colour; if you sample it for the deck, map colours to the `brand.md` palette instead of adding new hues.
