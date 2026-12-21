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
- Front matter: one `key: value` per line, paths relative to the repository root; read by `scaffold.mjs` and
  `build/layout.js`.

| Key | Values |
|---|---|
| `audience` | One-line reader, familiarity, goal, tone and depth summary; evidence in `## Audience`. Authoring context only, never a reason to weaken evidence or accessibility |
| `people` | `mascots` (default; Mona and Ducky) or `github` (only with author opt-in and consent for real logins/avatars) |
| `engines` | `workflow` (default; declared engine) or `random` (seeded diversity) |
| `visualization` | `editorial` (default), `analytical` (precision, familiar encodings, little animation) or `experimental` (bespoke metaphors, SVG, data comics); see `visual-language-record.md` §6 |
| `imageGeneration` | `auto` (optional, subject to authorization) or `off` to disable all image generation, including MCP, brand tools and AI edits, across child sessions. Existing approved assets still render with required disclosure. See [image direction](images.md). |
| `voice` | Optional folder outside the deck; scaffold copies it to `<deck>/voice/` (default). See `voice.md` |
| `staleness` | Optional JSON overriding staleness heuristics; see `staleness.md` |
| `social-title`, `social-description`, `social-image`, `social-image-alt` | Optional share preview (below) |
| `short-url` | Optional external short link redirecting to `url` (below) |
| `tests`, `stories` | Optional host paths ([integrations](setup-discover.md#4-check-integrations)); omit when absent |

Share previews:

- Use the deployed `url`, a short title and description from the public README/About text, and a public
  landscape PNG/JPEG (~1200 × 630) that loads without authentication.
- Absolute HTTP(S) URLs, no credentials or fragments; public text only, never secrets. Quote values containing `#`.
- Scaffold writes the tags only into new `index.html`; edit `<head>` of existing decks instead of rescaffolding.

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
social-image: https://OWNER.github.io/REPO/cracktro/cover.png
social-image-alt: Title slide of the project tour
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
| `--dir DIR` | Overrides `deck`; relative to the repository root; refuses paths outside it or the OS temp folder |
| `--minimal` | Title, generated band header, one content slide and finale |
| `--scheme light\|dark\|auto` | Tutorial and light skeleton use the GitHub skin; `auto` follows viewer preference; `dark` starts in `night`; `--minimal --scheme auto` has no skin ([themes](theme.md)) |
| `--reading [--only <id>]` | Refresh source captions/metadata for static preview for all slides or just one ([slide metadata](slides.md#format)) |
| `--sync-scripts` | Sync slide script tags in `index.html` to `<slides>` order and add tags for detected or `--with` page modules |
| `--stage <out-dir>` | Validate and build existing sources without starter content into a new path; source files untouched. No separate `--validate-sources` needed. For a handwritten index, include the [required metadata hooks](setup-build.md#required-metadata-hooks). |

- Fresh scaffolds write starter slides as `<deck>/deck/<id>.js` with `scope: true` (`--modular` still accepted).
  `node <skill-dir>/split-deck.mjs` splits a legacy monolithic `deck.js`.
- Fresh decks use [one Markdown file per slide](slides.md#one-file-per-slide),
  including band headers. For existing inline lists, run `node <skill-dir>/split-slides.mjs`.
- Captions are seeded once; host builds refresh served/emitted metadata, never that source file.

### Favicon and social card

- New decks get an editable `favicon.svg` and `og.html` beside `index.html`. `og.html` starts with the title
  (or `social-title`), `social-description`, bundled fonts and the starter palette; it does not follow later
  theme or title edits. Scaffold never replaces these or adds them to existing talk HTML.
- Every deck must configure a favicon. Replace the placeholder with one mined from the repository's theme
  (favicons, `manifest.json` icons and `theme_color`, logo, skin canvas and hero hue) per
  [Favicon](default-deck-theme.md#favicon). For an existing deck add `favicon.svg` and
  `<link rel="icon" href="./favicon.svg" type="image/svg+xml">` to its `<head>` (and `og.html`).
- Render the card with the preview running (use the actual deck URL path and output path):

  ```bash
  node <skill-dir>/verify/social.mjs http://127.0.0.1:4329/cracktro/og.html --out <deck>/og.png
  ```

  Exactly **1200 × 630**; waits for fonts/images; rejects overflow or failed assets; refuses to overwrite an
  existing output (pick a new `--out` when iterating). Needs the same optional Playwright/Chromium or
  `CHROME_PATH` as `verify/shoot.mjs` ([prerequisites](setup-verify.md#optional-screenshot-verification));
  installs nothing.
- Rendering never edits layout or HTML, and no image metadata is invented: without `social-image` a new deck
  keeps a text-only Twitter card. Publish the PNG, confirm its public URL loads, then set `social-image` and
  `social-image-alt`. For an existing deck also update `og:image`, `twitter:image`, matching `*:image:alt`
  and `twitter:card=summary_large_image`. A configured `social-image` always wins. Never link an
  unpublished PNG. Raster touch icons are not generated.
