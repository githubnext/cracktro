---
keywords: setup layout, cracktro.md, audience, creative contract, preview paths, deployment, scaffold.mjs, social metadata, Open Graph, validate-sources
---

# Setup: mine the audience and write the layout

Writes `.github/cracktro.md` after [discovery](setup-discover.md).
For a [workspace](workspaces.md), use the member layout instead. Reuse the
audience and creative sections below, not the standalone release, runtime,
installation or publisher settings.

### Mine the audience

- If `audience` is missing, blank or still an example, mine it from the consuming repository before
  planning slides, even when `.github/cracktro.md` already exists. Do this without waiting for a user
  answer.
- Prefer talk/event brief. Check README, docs landing page, tutorials, examples and CONTRIBUTING
  for readers, tasks, assumed knowledge. Issues/discussions reveal gaps.
- Never infer expertise from titles, language or popularity.
- Record `audience` summary (one line) and `## Audience`: groups, goals, familiarity with
  domain/product/tools, prerequisites, tone, depth. Primary readers first; specialist detail optional.
- Cite `path:line` or public URLs. Separate evidence from assumptions. The user's
  explicit audience takes precedence over inferred signals.
- Sparse evidence: mark provisional, list unknowns. No known prerequisites?
  Label “no project-specific knowledge” as assumption.
- Backfill the existing layout before authoring or remaking slides; leave other layout settings alone.
  Preserve a valid `audience` when adding its missing section.

## 5. Write `.github/cracktro.md`

- Show `deck`, `url`, deployment, audience. Confirm paths and deployment from evidence
  or explicit instructions. If unclear, continue in a fresh isolated, unpublished
  workspace with its own `.github/cracktro.md`, `deck: cracktro`, `serve: .`,
  `slides: cracktro/slides.md` and no deployed `url`. Use [HTTP preview](setup-discover.md#preview-with-servemjs)
  and record the intended host (GitHub Pages by default) and missing deployment details
  under `## Deployment`. An unknown URL is not a reason to use `--offline`.
  Never overwrite a site or enable publishing without authorization.
  Audience-only backfill: no confirmation.
- For new talks, fill the creative section in place at [handoff](creative-direction.md#hand-off-to-production).
  Keep all nine labeled bullets and the band map below, even in autopilot.
  Use Markdown below the front matter, not new keys or a separate `Cracktro.md`.
  Setup alone need not invent direction. Preserve existing layout and host sections.
- Gitignore `<skill-dir>`. Never commit or vendor skill.
- `release`: `<skill-dir>/SKILL.md` `metadata.github-ref` minus `refs/tags/`.
  Before dispatch, match `node <skill-dir>/scaffold.mjs --version` to the
  reviewed immutable tag and the layout pin. Never copy sample values or write
  placeholders. Missing, unversioned or mismatched? [Restore the reviewed installation](setup-install.md);
  never silently change the pin. If unresolved, retain the creative draft,
  report the setup blocker and continue independent planning without waiting.
  Do not claim production started or dispatch dependent work.
- Source-repository contributors testing the skill itself can run the reviewed
  checkout's `scaffold.mjs --root <isolated-fixture>` without a release pin.
  Keep the fixture unpublished; this is not a substitute for a pinned consumer
  installation. If the skill isn't registered with the host, read the checkout's
  `skills/cracktro/SKILL.md` and its linked guides directly.
- Commit deck including `runtime.js`, `pdf.js`, `debug.js`, `fonts/`, `README.md`
  (update bootstrap, seeded once). Shared runtime: publish once alongside decks.
- Front matter: one `key: value` per line. Repo-relative paths (`scaffold.mjs`, `build/layout.js`).
- `runtime` (optional): directory containing `runtime.js`, relative to the layout root and inside `serve`.
  Omit it for a self-contained deck. For example, if the root layout has `deck: demo` and `serve: .`,
  a layout in `demos/example/` can use `deck: .`, `serve: ../..` and `runtime: ../../demo`.
  Run `node <skill-dir>/scaffold.mjs --root . --root demos/example` from the checkout root.
  Repeat `--root` per layout, including runtime owner. Scaffold validates layouts and paths first,
  installs combined dependencies once, links per-page scripts. Owner omitted: runtime read-only.
  Migrate links with normal scaffold first. Then scaffold and `--runtime-only` prune matching local
  copies and empty directories. Review unverifiable files manually. Unchanged files stay untouched.
  Prefer runtime-relative URLs.
  Literal imports and worker model URLs that resolve beside the deck (for example,
  `import("./animation.js")` in `deck.js` or `new URL("../physics2d.js", import.meta.url)`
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
| `dataSnapshots` | `on` (default) or `off` to prohibit creating, refreshing or bundling data snapshots for the deck. See [data refresh](data-refresh.md#snapshot-opt-out). |
| `ontology` | `off` (default) or `on` to append the [Ontology explorer](bibliography.md#ontology-explorer) from a reviewed, publication-approved `.github/cracktro-ontology.json` snapshot. It shares the final band with the automatic Bibliography when present. |
| `checkpoints` | `off` (default) or `on` (needs `ontology: on`) to add a deck-wide [checkpoint](checkpoints.md) from the published ontology. |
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

## Creative direction

- Brief: <event, duration, tone, intent and observable learning goal; constraints and access>
- Story: <hook and premise → discoveries and emotional turns → climax → finale and takeaway>
- Skin: <identity, palette, type, materials, illustration, composition, medium and recurring motif>
- Cracktro-ness: <presentation to immersive demo; participation, controls and equivalent fallback>

Bands / storyboard:
- <band-id>: P1 <entry> → P2 <discovery and exit>; <purpose, objective, action, energy and visual cues>

- References: <approved art IDs or inline frames; color and motion progression>
- Confirmed: <explicit operator choices, vetoes and scope delegated, or none>
- Inferred: <agent choices and reasons, including delegated solutions and defaults for unknowns>
- Acceptance: <what a reader should notice, explain or do; final callback and access checks>
- Production: <ordered work, dependencies and review plan>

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

Repo root: `node <skill-dir>/scaffold.mjs`. Seeds tutorial at `deck`; preserves talk content.

| Flag | Effect |
|---|---|
| `--root DIR` | Select a layout root. Repeat for a set of decks sharing a runtime. |
| `--runtime-only` | Refresh existing runtime files and dependencies without changing HTML or captions. |
| `--typecheck` | Require TypeScript 7 to check each deck's `deck.js` and `deck/*.js` against the installed runtime declarations. Diagnostics fail the command; no JavaScript is executed or emitted. |
| `--dir DIR` | Overrides `deck`; relative to the repository root; refuses paths outside it or the OS temp folder |
| `--minimal` | Title, generated band header, one content slide and finale |
| `--scheme light\|dark\|auto` | `auto` follows viewer preference. The tutorial starts in `github` (`night` for `dark`). New minimal and light skeletons use a [project-name fallback](theme-skins.md#choosing-a-skin). |
| `--skin NAME` | Built-in skin for a new `--minimal` or `--scheme light` deck instead of the fallback (e.g. `academic` for a research talk). Rejects unknown names before writing. |
| `--title TEXT` | New deck title. Default: the layout's `social-title`, else the repository name. |
| `--reading [--only <id>]` | Refresh source captions and [slide metadata](slides.md#format). Use the full run to refresh bibliography exports and [spatial preview](mechanics-spatial.md#design-a-spread) routing. |
| `--sync-scripts` | Sync slide script tags in `<slides>` order, skip [unused starter copies](mechanics-slides.md#slide-files), and add tags for detected or `--with` page modules. A local runtime gets missing page modules and dependencies, plus any explicitly loaded engine scripts and their dependencies (including optional modules such as graph); existing files are never overwritten, and an authored `scenes.js` remains authored. This is not an engine refresh. |
| `--stage <out-dir>` | Validate and build existing sources without starter content into a new path; source files untouched. No separate `--validate-sources` needed. For a handwritten index, include the [required metadata hooks](setup-build.md#required-metadata-hooks). |

- Normal scaffolds check JavaScript automatically when TypeScript 7 is installed in [CRACKTRO_LSP_TOOLS](lsp.md).
  For CI or other modes, pass `--typecheck` (also accepts `tsc` on `PATH`), e.g.
  `npx --yes --package=typescript@7.1.2 node <skill-dir>/scaffold.mjs --validate-sources --typecheck`.
  Scaffold never downloads a compiler and uses its own JavaScript checking settings, not the host `tsconfig.json`.
- Fresh scaffolds write starter slides as `<deck>/deck/<id>.js` with `scope: true` (`--modular` still accepted).
  `node <skill-dir>/split-deck.mjs` splits a legacy monolithic `deck.js`.
- `--sync-scripts` leaves existing engine files and external runtimes untouched. For runtime
  updates or additional worker and lazy modules, run `--runtime-only` separately (include
  the owner and consumers for a shared runtime). In a [workspace](workspaces.md), rebuild the preview instead.
- Fresh decks use [one Markdown file per slide](slides.md#one-file-per-slide),
  including band headers. For existing inline lists, run `node <skill-dir>/split-slides.mjs`.
- `--minimal` is a starter, not an empty deck. Replace or remove `first-idea`,
  `next-step` and `your-story` as needed from the slide list, linked Markdown
  and JS modules, then run `--sync-scripts`. Keep `last` in `deck.js` set to
  the finale **group**, not a slide ID. Fresh minimal and light decks get a
  README with preview and update instructions but no tutorial-only examples.
- A short story band is fine if it has a question, progression and payoff.
  If lint reports `deck/band-size`, add the authored arc to `bands` in
  `<deck>/stories/deck.json` (merge into the existing inventory, if any):
  `{"bands":[{"id":"story","arc":"Ask which cutoff catches more cases; compare two cutoffs; explain the precision tradeoff."}]}`
  Use your actual band ID and arc. This records intent for lint; it does not
  change the [liveness checks](story-rank.md#deck-liveness).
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
- At the same time, review the [logo sticker](default-deck-theme.md#logo-sticker)
  generated by scaffold (`sticker.svg`, overridden by `sticker.png`). This is a
  separate print asset, not the social image or loader thumbnail.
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
- `url`: deployed address including project path. `social-image-alt`: describe actual image.
  Default `<deck>/og.png`: omit `social-image`. Custom cover: set absolute public `social-image`
  **before** sync. Preserve approved covers. No previews, private attachments or temporary URLs.
- From the host root, **before staging or building**:

  ```bash
  node <skill-dir>/verify/social-card.mjs --write
  node <skill-dir>/verify/social-card.mjs
  node <skill-dir>/verify/page-metadata.mjs
  ```

  For a workspace member, run from its directory or pass `--root <member-path>`
  so the check reads that member's `Cracktro.md`.

  `--write`: render missing `og.png` from `og.html` at **1200 × 630**
  ([Playwright/Chromium](setup-verify.md#optional-screenshot-verification)).
  Sync `og:image`, `twitter:image`, both alt tags and `twitter:card=summary_large_image`
  in `index.html`. Never overwrite images or edit layout. No flags: read-only.
  Local images: match deck URL paths; include type, dimensions and loader thumbnail.
  Unsupported custom loader? Update manually. External URLs: metadata only, no startup fetch.
  Verify anonymous access separately.
- `page-metadata.mjs` is a read-only source lint for published layouts. It reports missing or
  mismatched title, description, canonical URL, Open Graph and Twitter tags, image/alt text
  and the presentation JSON-LD URL. It compares configured social copy with the page;
  update existing HTML manually. With thumbnail generation off and no advertised image,
  it accepts a text-only `summary` card. It does not fetch the page or validate image bytes;
  use the social-card checks for those.
- Inspect thumbnail. Reject blank, clipped, generic or stale art. **Commit cover** with
  template and page, never review screenshots. Check build output.
  Deployed: `node <skill-dir>/verify/social-card.mjs --live` checks anonymous raw page
  and image (landscape PNG/JPEG, minimum 600 × 315, maximum 5 MiB).
  Report unavailable checks separately. Local pass doesn't verify live. Teams caches previews.
- Without `url`, `--write` prepares `og.png` and the loader only; defer public tags and live
  verification. To refresh an existing cover, use the render-only command with the
  actual preview path and a **new** output; review before replacing a generated cover:
  `node <skill-dir>/verify/social.mjs http://127.0.0.1:4329/cracktro/og.html --out <deck>/og-new.png`.
  It waits for fonts/images and rejects overflow, failed assets and existing files.
