# Setup: mine the audience and write the layout

Writes `.github/cracktro.md` after [discovery](setup-discover.md).

### Mine the audience

- If `audience` is missing, blank or still an example, mine it from the consuming repository before
  planning slides, even when `.github/cracktro.md` already exists. Do this without waiting for a user
  answer.
- Sources: README, docs landing page, tutorials, examples and CONTRIBUTING (intended readers, common tasks,
  what docs explain versus assume). A talk or event brief beats general product docs: product users are not
  always the deck's readers. Use issue/discussion questions to find concepts needing explanation.
- Never infer expertise from contributor job titles, language choices or repository popularity.
- Record a one-line `audience` front-matter summary plus an `## Audience` section (template below): reader
  groups, their goal or decision, domain/product/tool familiarity, prerequisites to explain, tone, depth.
- Mixed audiences: name the primary group; keep the main story clear to it; make specialist detail optional.
- Cite `path:line` or public URLs. Separate evidence from assumptions. The user's
  explicit audience takes precedence over inferred signals.
- Sparse evidence: record a provisional audience from the strongest signals and state unknowns. No
  established prerequisites: assume no project-specific knowledge, labelled as an editorial assumption.
- Show the mined audience with a new layout proposal, but do not block on confirmation. Backfill the existing layout before
  authoring or remaking slides; leave other layout settings alone. If `audience` is set but its section is
  missing, mine the context without replacing the audience.

## 5. Write `.github/cracktro.md`

- Show `deck`, `url`, deployment and audience. Confirm a new layout's paths and deployment before writing;
  an audience-only backfill needs no confirmation.
- Never commit or vendor the skill; gitignore `<skill-dir>` inside the repository.
- `release`: the tag from `<skill-dir>/SKILL.md` `metadata.github-ref` without `refs/tags/`. Not installed
  from a release? Reinstall one first.
- Commit the scaffolded deck, including `runtime.js`, `pdf.js`, `debug.js`, `fonts/` and `README.md` (the page
  loads the engine files; the README, written only when missing, bootstraps an update without the skill).
  For a shared runtime, publish the common directory alongside the decks instead of vendoring every script per deck.
- Front matter: one `key: value` per line, paths relative to the repository root; read by `scaffold.mjs` and
  `build/layout.js`.
- `runtime` (optional): directory containing `runtime.js`, relative to the layout root and inside `serve`.
  Omit it for a self-contained deck. For example, if the root layout has `deck: demo` and `serve: .`,
  a layout in `demos/example/` can use `deck: .`, `serve: ../..` and `runtime: ../../demo`.
  Run `node <skill-dir>/scaffold.mjs --root . --root demos/example` from the checkout root.
  Repeat `--root` for every layout, including the deck that owns the runtime. Scaffold checks the
  layouts and destination paths before writing any deck, then installs the combined dependencies
  once for the owner and links only each page's own engine scripts.
  Without the owner, `runtime` is a read-only reference: scaffold does not create or update that directory.
  Once the page links to the shared engine, scaffold and `--runtime-only` remove redundant local
  copies matching the installed engine and prune empty directories. Modified or older files that
  cannot be verified are left for review. Run normal scaffold first to migrate local script links.
  Unchanged engine files are not rewritten. Prefer runtime-relative URLs to avoid extra copies.
  Literal imports and worker model URLs that resolve beside the deck (for example,
  `import("./loop.js")` in `deck.js` or `new URL("../physics2d.js", document.currentScript.src)`
  in a slide) still need local files. Scaffold maintains those dependencies without rewriting slide code.
  Decks with a `workers/` directory keep the small `slide-worker.js` bootstrap beside it so
  `registerWorker` always loads that deck's own code.
  `--dir` selects a standalone deck. `--stage` makes a standalone copy with local engine links and social-card fonts
  without changing the source, including when combined with `--dir`.

| Key | Values |
|---|---|
| `audience` | One-line reader, familiarity, goal, tone and depth summary; evidence in `## Audience`. Authoring context only, never a reason to weaken evidence or accessibility |
| `people` | `mascots` (default; Mona and Ducky) or `github` (only with author opt-in and consent for real logins/avatars) |
| `engines` | `workflow` (default; declared engine) or `random` (seeded diversity) |
| `visualization` | `editorial` (default), `analytical` (precision, familiar encodings, little animation) or `experimental` (bespoke metaphors, SVG, data comics); see `visual-language-record.md` §6 |
| `imageGeneration` | `auto` (default, subject to authorization) or `off` for slide imagery, including MCP, brand tools and AI edits. See [image direction](images.md). |
| `thumbnailGeneration` | `on` (default) or `off`, independently of `imageGeneration`. Controls social and loading-screen thumbnail creation, not reuse of approved covers. |
| `ontology` | `off` (default) or `on` to append the [Ontology explorer](bibliography.md#ontology-explorer) from a reviewed, publication-approved `.github/cracktro-ontology.json` snapshot. It shares the final band with the automatic Bibliography when present. |
| `voice` | Optional folder outside the deck; scaffold copies it to `<deck>/voice/` (default). See `voice.md` |
| `staleness` | Optional JSON overriding staleness heuristics; see `staleness.md` |
| `social-title`, `social-description`, `social-image-alt`, `social-image` | Public share copy, required image alt text for publishing, optional custom image URL (defaults to `og.png` beside the page) |
| `short-url` | Optional external short link redirecting to `url` (below) |
| `tests`, `stories` | Optional host paths ([integrations](setup-discover.md#4-check-integrations)); omit when absent |

Share previews:

- Use the deployed `url`, a short title and description from the public README/About text, and a public
  landscape PNG/JPEG (~1200 × 630) that loads without authentication.
- Absolute HTTP(S) URLs, no credentials or fragments; public text only, never secrets. Quote values containing `#`.
- Scaffold seeds only new `index.html` files. Keep existing titles and descriptions current by hand;
  [prepare the image tags](#favicon-and-social-card) before staging, including on the first deployment.

Short link:

- Create and own the redirect with its service (`gh.io`, `aka.ms`, `bit.ly`); Cracktro never creates or checks it.
- Scaffold writes `<link rel="shortlink">` and JSON-LD `sameAs` into new pages; builds (CLI, API, Vite, Astro,
  `--stage`) add both to served/built pages of existing decks, replacing older `shortlink` tags and keeping
  other `sameAs`. Source HTML is unchanged. Override per build with `--short-url URL` (API `shortUrl`).

```markdown
---
deck: website/static/cracktro
slides: website/static/cracktro/slides.md
serve: website/static
url: https://OWNER.github.io/REPO/cracktro/
audience: "Software practitioners new to this project; understand its value and workflow; calm, concrete tone; conceptual overview with optional code detail"
social-title: "Project: An interactive tour"
social-description: Explore how the project works in an interactive talk deck.
thumbnailGeneration: on
social-image-alt: Project tour title above a diagram of the build pipeline
short-url: https://gh.io/project-tour
people: mascots
engines: workflow
visualization: editorial
release: vMAJOR.MINOR.PATCH
tests: website/tests/deck.spec.ts
stories: cracktro-stories
---

# Cracktro deck layout

Generated by the cracktro skill (setup.md); update when the docs or deployment change.

## Audience

<primary readers/viewers and their goal or decision; distinguish them from product users>
<known domain, product and tool familiarity; unfamiliar concepts/acronyms to introduce>
<tone and expected complexity; main-line depth versus optional technical detail>
<evidence: repository path:line, public URL or explicit user brief; mark inferences and open assumptions>

## Skill

Gitignored; reinstall after a fresh clone (`cracktro-setup` does this on demand):

    gh skill install githubnext/cracktro skills/cracktro@<release> --agent universal --force </dev/null

CI pins the same `release` (<workflow file and step, or "none">). To upgrade, change `release` here
and in CI, reinstall, rerun the scaffold and commit refreshed engine files. The deck's `README.md`
bootstraps this on request.

## Docs system

<system and version, config file, static folder, base URL; evidence `path:line`>

## Deployment

<workflow and job, build command, uploaded folder, trigger paths, Pages source and URL; or "not published">

## Preview

<static server command and URL; docs dev command and the deck URL under it>

## Integrations

<one line each: captions/JSON-LD, voice, tests, stories, evidence/refresh:
available (how) or unavailable; omit optional tests/stories front matter above
when there is no corresponding host path>

## Before publishing

<steps to deploy a change: trigger paths, required build, links to fix (canonical, Open Graph)>
```

Replace example paths and audience with findings, set the actual `release`, and remove unavailable `tests`/`stories`.

### Scaffold

From the repository root run `node <skill-dir>/scaffold.mjs`: it creates a tutorial at `deck` without
replacing talk content.

| Flag | Effect |
|---|---|
| `--root DIR` | Select a layout root. Repeat for a set of decks sharing a runtime. |
| `--runtime-only` | Refresh existing runtime files and dependencies without changing HTML or captions. |
| `--typecheck` | Require TypeScript to check each deck's `deck.js` and `deck/*.js` against the installed runtime declarations. Diagnostics fail the command; no JavaScript is executed or emitted. |
| `--dir DIR` | Overrides `deck`; relative to the repository root; refuses paths outside it or the OS temp folder |
| `--minimal` | Title, generated band header, one content slide and finale |
| `--scheme light\|dark\|auto` | Tutorial and light skeleton use the GitHub skin; `auto` follows viewer preference; `dark` starts in `night`; `--minimal --scheme auto` has no skin ([themes](theme.md)) |
| `--reading [--only <id>]` | Refresh source captions/metadata for static preview for all slides or just one ([slide metadata](slides.md#format)) |
| `--sync-scripts` | Sync slide script tags in `index.html` to `<slides>` order and add tags for detected or `--with` page modules |
| `--stage <out-dir>` | Validate and build existing sources without starter content into a new path; source files untouched. No separate `--validate-sources` needed. For a handwritten index, include the [required metadata hooks](setup-build.md#required-metadata-hooks). |

- Normal scaffolds check JavaScript automatically when TypeScript is installed in [CRACKTRO_LSP_TOOLS](lsp.md).
  For CI or other modes, pass `--typecheck` (also accepts `tsc` on `PATH`), e.g.
  `npx --yes --package=typescript@5.9.3 node <skill-dir>/scaffold.mjs --validate-sources --typecheck`.
  Scaffold itself never downloads a compiler.
- Fresh scaffolds write starter slides as `<deck>/deck/<id>.js` with `scope: true` (`--modular` still accepted).
  `node <skill-dir>/split-deck.mjs` splits a legacy monolithic `deck.js`.
- Fresh decks use [one Markdown file per slide](slides.md#one-file-per-slide),
  including band headers. For existing inline lists, run `node <skill-dir>/split-slides.mjs`.
- Captions are seeded once; host builds refresh served/emitted metadata, never that source file.

### Favicon and social card

- New decks get an editable `favicon.svg` and, by default, `og.html` beside `index.html`. `og.html` starts with the title
  (or `social-title`), `social-description`, bundled fonts and the starter palette; it does not follow later
  theme or title edits. Scaffold never replaces these or adds them to existing talk HTML.
- Every deck must configure a favicon. Replace the placeholder with one mined from the repository's theme
  (favicons, `manifest.json` icons and `theme_color`, logo, skin canvas and hero hue) per
  [Favicon](default-deck-theme.md#favicon). Update `favicon.svg` with the card's motif and
  check it at 16 × 16, even when thumbnail generation is off. `social-card.mjs --write` adds
  missing links in `index.html` and `og.html` without replacing artwork or custom icon links.
- **Generate a share image by default**, even with `imageGeneration: off`. `thumbnailGeneration: off`
  skips the template and all thumbnail generation. Do not discover tools for that use. Preserve
  existing assets; reuse an existing `og.png` or set `social-image` for another approved cover.
  With neither, report the opt-out. If you remove the default `og.png`, rerun `--write`
  to restore the text-only preview and loader. `--live` still checks images advertised by the page.
  Pass both settings to children. `on` is not consent for provider calls. Prefer native SVG; if
  authorized AI generation or editing is needed, bake **Made with AI** visibly into the thumbnail.
- Teams and other link previews read the static
  `<head>` without running the deck. A favicon, `og.html` alone or a `summary` card is not enough.
  Match `og.html` to the final title, palette and a distinctive visual from the talk. Keep the
  subject centered and recognizable in a small center crop. Use public copy and approved artwork;
  follow [image direction](images.md). For older decks, author the missing template or supply a cover.
- Set `url` to the deployed deck address (include the project path) and `social-image-alt` to a
  description of the actual image. Normally omit `social-image`: the card uses `<deck>/og.png`.
  For an existing custom cover, record its absolute public URL in `social-image` **before** syncing.
  Preserve approved covers; never point at a preview server, private attachment or temporary URL.
- From the host root, **before staging or building**:

  ```bash
  node <skill-dir>/verify/social-card.mjs --write
  node <skill-dir>/verify/social-card.mjs
  ```

  `--write` renders a missing `og.png` from local `og.html` at **1200 × 630** with
  [Playwright/Chromium](setup-verify.md#optional-screenshot-verification), then syncs `og:image`,
  `twitter:image`, both alt tags and `twitter:card=summary_large_image` in `index.html`. It adds
  type and dimensions from local files. The scaffold's loading screen reuses the local image
  without delaying startup; the check reports when a custom loader has no supported thumbnail
  slot and leaves that markup for you to update by hand. External URLs stay in metadata
  only, so opening a deck does not contact a third-party image host.
  It never overwrites images or edits the layout. Without
  flags the check is read-only. Images under the deck URL must exist in the corresponding deck
  path. For external images the local check covers metadata only: confirm anonymous access separately.
- Open the image at thumbnail size. Reject blank, clipped, generic or stale art. **Commit the cover**
  with the template and page, unlike review screenshots. Confirm the build includes the file.
  After deployment run `node <skill-dir>/verify/social-card.mjs --live` to check the raw page and
  image anonymously (PNG/JPEG, landscape, at least 600 × 315, at most 5 MiB). Report unavailable
  checks separately; a local pass does not prove the live preview. Teams can cache old previews.
- Without `url`, `--write` prepares `og.png` and the loader only; defer public tags and live
  verification. To refresh an existing cover, use the render-only command with the
  actual preview path and a **new** output; review before replacing a generated cover:
  `node <skill-dir>/verify/social.mjs http://127.0.0.1:4329/cracktro/og.html --out <deck>/og-new.png`.
  It waits for fonts/images and rejects overflow, failed assets and existing files.
