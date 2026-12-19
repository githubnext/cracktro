# First run: discover the deck layout and audience

When `.github/cracktro.md` is missing, inspect the repository read-only, then write the layout below.
Later cracktro tasks read it. gh-aw's `.github/cracktro.md` is one example (Astro Starlight, `docs/public/`);
repositories differ. Cite evidence; never invent values. Cracktro is static: prefer GitHub Pages and reuse
an existing publisher.

## Install

Install a reviewed immutable [release](https://github.com/githubnext/cracktro/releases);
keep `.agents/skills/cracktro/` out of Git. Prefer the
[release tarball](#fast-install-from-a-release-tarball) install below: it
resolves the release tag to its commit SHA, downloads that commit's tarball and
unpacks the skill, with no `gh` API calls. If its tool check fails, install
with `gh` instead:

```bash
gh skill install githubnext/cracktro skills/cracktro@vX.Y.Z --agent universal --force </dev/null
echo ".agents/skills/cracktro/" >> .gitignore
```

Use `</dev/null` in agent shells so installation cannot hang waiting for stdin,
even with an explicit skill path and `--force`.

On demand instead: commit the `cracktro-setup` skill; it installs `release` from `.github/cracktro.md` when
missing. Choose a release containing `cracktro-setup`:

```bash
gh skill install githubnext/cracktro skills/cracktro-setup@vX.Y.Z --agent universal --force </dev/null
```

Brand Grid research:

```bash
gh skill install github/gh-aw brand-guidelines-research --agent universal --allow-hidden-dirs --pin main </dev/null
```

### When SAML blocks GitHub CLI

If `gh api` or `gh skill install` gets HTTP 403 because your enterprise SAML
token cannot read the public Cracktro repository, don't retry with that token.
If your organization permits anonymous access, get the latest stable release
metadata without GitHub credentials:

```sh
curl --disable -fsSL --max-time 30 https://api.github.com/repos/githubnext/cracktro/releases/latest
```

For an existing pin, use `https://api.github.com/repos/githubnext/cracktro/releases/tags/<tag>`
instead. Review the release, require `"immutable": true`, and use its exact
`tag_name` with the [release tarball script](#fast-install-from-a-release-tarball).
For a reinstall, keep the layout's existing pin; don't switch to latest.
Do not pass an authorization header or token. If anonymous access is not
permitted, the release cannot be verified, or the install fails, stop and
report the problem rather than switching tags or retrying with the blocked token.

### Fast install from a release tarball

Run this from the consuming repository root in a POSIX shell, replacing
`vX.Y.Z` with the reviewed tag (the layout's `release` for a reinstall). It
first checks that `git`, `curl`, `tar` and `awk` are available and stops with
exit code 127 if one is missing; use the `gh skill install` command above only
if it can access the repository. It resolves the tag to its commit SHA with
`git ls-remote` (outside the consuming repository and without inherited Git
configuration), downloads `archive/<sha>.tar.gz` with `curl` and checks
the archive, retrying each network step up to three times with backoff. It
unpacks only `skills/cracktro`, stages it beside `.agents/skills/cracktro/`
and swaps it in only after a complete copy, and records `github-repo`, `github-ref`,
`github-path` and `github-tree-sha` (computed locally with `git write-tree`)
metadata, as `gh skill install` does, so `node .agents/skills/cracktro/scaffold.mjs --version`
reports the tag. If the tag is missing or retries are exhausted, stop and report the error;
don't substitute a branch or an unverified source.

```sh
(
  set -eu
  release=vX.Y.Z
  for tool in git curl tar awk; do
    command -v "$tool" >/dev/null || { echo "cracktro: missing $tool" >&2; exit 127; }
  done
  repo=https://github.com/githubnext/cracktro
  retry() {
    n=1
    until "$@"; do
      [ "$n" -lt 4 ] || { echo "cracktro: $1 failed after $n attempts" >&2; return 1; }
      echo "cracktro: $1 failed; retry $n/3" >&2
      sleep "$n"
      n=$((n + 1))
    done
  }
  tmp=$(mktemp -d)
  trap 'rm -rf -- "$tmp"' EXIT
  gitx() (
    unset GIT_CONFIG_PARAMETERS
    GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_COUNT=0 GIT_TERMINAL_PROMPT=0 GIT_ASKPASS= git "$@"
  )
  refs() (
    unset GIT_DIR GIT_WORK_TREE GIT_COMMON_DIR
    cd "$tmp" && gitx ls-remote "$repo.git" "refs/tags/$release" "refs/tags/$release^{}" > "$tmp/refs"
  )
  retry refs
  sha=$(sort -k2 "$tmp/refs" | tail -n1 | cut -f1)
  case "$sha" in *[!0-9a-f]* | "") echo "cracktro: no tag $release" >&2; exit 1 ;; esac
  [ ${#sha} -eq 40 ] || { echo "cracktro: bad SHA for $release" >&2; exit 1; }
  download() {
    curl --disable -fsSL --connect-timeout 20 --max-time 300 -o "$tmp/release.tar.gz" "$repo/archive/$sha.tar.gz" &&
      tar -tzf "$tmp/release.tar.gz" "cracktro-$sha/skills/cracktro/SKILL.md" >/dev/null
  }
  retry download
  mkdir "$tmp/src"
  tar -xzf "$tmp/release.tar.gz" -C "$tmp/src" --strip-components=1 "cracktro-$sha/skills/cracktro"
  export GIT_DIR="$tmp/git" GIT_WORK_TREE="$tmp/src"
  gitx init -q && gitx add -A skills/cracktro
  tree=$(gitx write-tree --prefix=skills/cracktro/)
  unset GIT_DIR GIT_WORK_TREE
  case "$tree" in *[!0-9a-f]* | "") echo "cracktro: cannot hash skills/cracktro" >&2; exit 1 ;; esac
  awk -v ref="refs/tags/$release" -v tree="$tree" '
    function stamp() {
      print "    github-repo: githubnext/cracktro"; print "    github-ref: " ref
      print "    github-path: skills/cracktro"; print "    github-tree-sha: " tree
    }
    NR > 1 && !done && /^metadata:[[:space:]]*$/ { print; stamp(); meta = 1; next }
    NR > 1 && !done && /^---[[:space:]]*$/ { if (!meta) { print "metadata:"; stamp() } done = 1 }
    { print }
  ' "$tmp/src/skills/cracktro/SKILL.md" > "$tmp/SKILL.md"
  grep -qx "    github-ref: refs/tags/$release" "$tmp/SKILL.md" || { echo "cracktro: cannot stamp SKILL.md" >&2; exit 1; }
  mv "$tmp/SKILL.md" "$tmp/src/skills/cracktro/SKILL.md"
  mkdir -p .agents/skills
  stage=.agents/skills/.cracktro-install.$$
  rm -rf "$stage"
  trap 'rm -rf -- "$tmp" "$stage"' EXIT
  cp -R "$tmp/src/skills/cracktro" "$stage"
  rm -rf .agents/skills/cracktro
  mv "$stage" .agents/skills/cracktro
)
node .agents/skills/cracktro/scaffold.mjs --version
```

Check that `--version` prints the expected tag before continuing, and keep
`.agents/skills/cracktro/` gitignored as above.

### Install with GitHub Actions

Reference this repository as an action in a workflow, such as the Copilot
cloud agent's `copilot-setup-steps.yml`. The action ref selects the release;
pin a reviewed tag or its commit SHA. The action installs from its own
download with `gh skill install --from-local` (no API access or token needed)
and records `github-repo` and `github-ref` metadata, so
`node .agents/skills/cracktro/scaffold.mjs --version` reports the tag.

```yaml
steps:
  - uses: actions/checkout@v5
  - id: cracktro
    uses: githubnext/cracktro@vX.Y.Z
    # with:
    #   skill: cracktro        # or cracktro-setup
    #   agent: universal       # any gh skill install --agent value
    #   scope: project         # or user
    #   dir: ""                # custom directory; overrides agent and scope
  - run: node "${{ steps.cracktro.outputs.path }}/scaffold.mjs" --version
```

Run it after `actions/checkout` so the project-scope install lands in the
repository. The `path` output is the installed skill directory. A SHA or
branch ref installs an unversioned skill whose metadata records that ref.

### Install with Git

This alternative uses a temporary Git checkout instead of a tarball. For SAML
errors, prefer the [anonymous `curl` fallback](#when-saml-blocks-github-cli).
Replace `vX.Y.Z` with the exact tag of a reviewed, immutable release. For a
reinstall, use the release pinned in `.github/cracktro.md`.

Run this from the consuming repository root in a POSIX shell. The temporary
Git checkout ignores inherited Git configuration (including URL-scoped
credential headers) and disables credential prompts. `gh` then installs from
that checkout, not from the GitHub API.
If the fetch or install fails, stop and report the error; don't substitute a
branch or an unverified source.

```sh
(
  set -eu
  release=vX.Y.Z
  checkout=$(mktemp -d)
  trap 'rm -rf -- "$checkout"' EXIT
  (
    unset GIT_CONFIG_PARAMETERS GIT_DIR GIT_WORK_TREE GIT_COMMON_DIR
    export GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_COUNT=0
    export GIT_TERMINAL_PROMPT=0 GIT_ASKPASS=
    git -C "$checkout" init --quiet --template=
    git -C "$checkout" fetch --quiet --depth=1 \
      https://github.com/githubnext/cracktro.git "refs/tags/$release"
    git -C "$checkout" checkout --quiet --detach FETCH_HEAD
  )
  gh skill install "$checkout" cracktro --from-local --agent universal --force </dev/null
)
```

In the installed `.agents/skills/cracktro/SKILL.md` front matter, add these
two entries to the existing `metadata:` mapping, using the tag you fetched:

```yaml
metadata:
    github-repo: githubnext/cracktro
    github-ref: refs/tags/vX.Y.Z
```

The local installer doesn't record the upstream release. These entries let
`node .agents/skills/cracktro/scaffold.mjs --version` report the tag and let
the scaffold stamp it into the deck. Check that the command prints the expected
tag before continuing. Keep `.agents/skills/cracktro/` gitignored, and repeat
this procedure for future Git installs rather than updating from the temporary
local path.

## 1. Find the docs system

Inspect the root and common docs folders (`docs/`, `website/`, `site/`, `www/`). Read only needed config.

| Evidence | System | Static files (copied as is) | Published base |
|---|---|---|---|
| `astro.config.*` | Astro / Starlight | `public/` | `site` + `base` |
| `docusaurus.config.*` | Docusaurus | `static/` | `url` + `baseUrl` |
| `.vitepress/config.*` | VitePress | `<srcDir>/public/` | `base` |
| `mkdocs.yml` | MkDocs | any non-Markdown file under `docs_dir` | `site_url` |
| `hugo.*`, `config.toml` with `baseURL` | Hugo | `static/` | `baseURL` |
| `_config.yml`, `Gemfile` with `jekyll` | Jekyll | any file not starting `_` or `.` | `url` + `baseurl` |
| `next.config.*` | Next.js (static export) | `public/` | `basePath` |
| `vite.config.*` | Vite | `publicDir` relative to Vite `root` (default `<root>/public`) | `base` |
| none | no docs site | a new top-level folder | Pages or none |

Multiple sites or monorepo: ask which hosts the deck. No docs site: propose standalone `cracktro/` on
GitHub Pages, either under `/cracktro/` or as the whole site ([Deck at the site root](#deck-at-the-site-root)).
Respect a choice not to publish.

## 2. Find the deployment

- Inspect `.yml` and `.yaml` files under `.github/workflows/` for
  `actions/deploy-pages`, `actions/upload-pages-artifact`, `peaceiris/actions-gh-pages`,
  `JamesIves/github-pages-deploy-action`, `publish-pages`, `gh-pages`, and shell pushes to any Pages source
  branch. Follow local reusable workflows and composite actions. Names or comments alone prove nothing.
  Record build and upload/publish jobs, `needs`, output directory, destination branch/folder, permissions,
  event conditions and trigger paths. Distinguish Pages from unrelated deployments.
- Pages settings: `. <skill-dir>/refresh/repo.sh && gh api "repos/$REPO/pages" --jq '{source, build_type, html_url, cname}'`
  (404: unavailable or unconfigured; report it, not a confirmed deployment).
  Direct branch publishing is an existing site even without a publishing workflow.
- Custom domain: `CNAME` in the static folder or Pages settings.
- Deck URL = published base + deck path under static folder + `/`.
- Default branch: `gh repo view --json defaultBranchRef --jq .defaultBranchRef.name`; do not assume `main`.
  After layout confirmation, [wire Pages](#6-wire-pages-publishing); do not merely record deployment.

## 3. Choose the paths

- `deck`: `<static folder>/cracktro` (index.html, runtime.js, deck.js, deck/<id>.js, fonts/). Avoid folders
  the generator renders or rewrites (Markdown pipelines, `_`-prefixed Jekyll folders).
- `slides`: `<deck>/slides.md`, unless the generator publishes or renders it (MkDocs, Jekyll, Hugo content).
  Otherwise place it outside the published tree, e.g. `.github/cracktro/slides.md`.
- `serve`: static preview root; deck URL is `/<deck relative to serve>/`. `serve` equal to `deck` publishes
  the deck at the site root (`/`).
- Preview: from the consuming checkout, run `node <skill-dir>/serve.mjs`. It needs only Node,
  reads this layout, binds `127.0.0.1:4329`, and prints the deck URL. Every response sends
  `Cache-Control: no-store` so reloads fetch edited scripts rather than stale cached bytes.
  For concurrent previews, use `node <skill-dir>/serve.mjs --port 0` to let the OS choose
  an available port, then open the exact URL printed by that process. This avoids port
  clashes and ensures you inspect this server rather than another agent's preview.
  `--dir DIR` previews a deck without a layout, serving its parent by default.
  `--live-repo owner/name` opts into a server-side GitHub star count for slides
  that request it; see [optional live data](data-refresh-live.md#optional-live-data-on-the-presentation-stage).
  Use `--dir DIR --serve ROOT` when the preview needs files from a different
  root that contains the deck. A deck equal to the serve root opens at `/`; nested decks retain their path.
  `--edit` adds **Organize slides** to the slide map (`G`). Drag to reorder, nest, or create a band,
  then choose **Save** to write the draft (see [Editing](slides.md#editing)).
  The server serves only files inside the resolved `serve` root, including symlink targets,
  and does not list directories. It refuses requests whose `Host` is not `127.0.0.1:PORT` or
  `localhost:PORT`, so DNS-rebinding pages cannot read it. Choose a root without private files: everything under it
  is available to local clients. This is a trusted-local-files preview, not a production server
  or a defense against concurrent malicious filesystem changes.
  Stop any older preview first and hard-reload once if a previous server cached assets;
  an existing service worker may also need to be unregistered.
  Also record the docs dev command (`package.json` or generator) for integrated preview.

### Vite and monorepos

Read resolved Vite config, not folder names. `root` may be nested; `publicDir` is relative to that root
or absolute. `publicDir: false` disables the public tree. Set `serve` to the actual public directory,
`deck` beneath it. Example: `root: "website"`, `publicDir: "static"` gives `serve: website/static`,
`deck: website/static/cracktro`. Layout paths are repository-relative, not Vite- or skill-relative.
For `root: "src", publicDir: false`, enable `publicDir: "../public"`; use `serve: public`,
`deck: public/cracktro`.

Vite copies public files unchanged. `/cracktro/runtime.js` ignores `base: "/project/"`; use deck-relative
script, font, image and voice URLs. Check both integrated `/project/cracktro/` and static preview.
The static server adds no Vite base, metadata or build output.

Exclude `<deck>/**` and installed skills from host-wide lint, formatting, type-checking and test discovery,
not just ESLint: these are standalone browser code and skill tools, not application modules.
Use each tool's ignore/discovery configuration; Git ignores alone do not stop scans.
For ESLint use flat-config global ignores; preserve Vitest defaults when extending `test.exclude`.
Do not suppress the reusable skill's own tests.

In the host repository's root `.gitattributes`, add the confirmed repository-relative deck path
(replace `<deck>`, for example `public/cracktro`):

```gitattributes
<deck>/** text=auto eol=lf
```

This keeps detected deck text files LF on Windows even with `core.autocrlf`, avoiding
repeated "LF will be replaced by CRLF" warnings. `text=auto` leaves binary images, fonts
and audio unmodified; forcing `text` for the whole deck can corrupt them. Preserve
existing host rules and any more-specific binary `-text` overrides.

## 4. Check integrations

Optional; mark available only with evidence.

- Captions, reading metadata, JSON-LD, agent-guide index: wire Astro, Vite or build API/CLI into the docs
  build; see [Build integration](#build-integration). It refreshes served/build-output metadata, not
  source-side `captions.js`. For static preview after slide-list edits, run
  `node <skill-dir>/scaffold.mjs --reading` to regenerate the loaded source metadata script
  (`captions.js`, or `reading.js` on older pages) without changing authored talk files.
  It warns if the slide list still contains the `Minimal authoring skeleton:` marker.
  Replace the placeholder descriptions and captions to match the deck, then remove the marker.
- Voice track: needs `voice.md` and its parser import.
- Deck tests: optional `tests` points to an existing host browser spec. Record runner and prerequisites;
  never assume `docs/tests/talk.spec.ts` exists, and never copy Cracktro engine unit tests into the host
  spec (`build/cli.mjs --lint --tests` flags anti-patterns such as positional `#3` navigation and
  `new Function` deck evals). Run `node <skill-dir>/verify/ci.mjs --serve --tests` to gate source hygiene,
  metadata/deck parity, static deck/CSS/test lint, recorded voice sync, and single-browser smoke + overflow
  in one command (omit `--serve` when no browser harness is installed, or pass `--url <deck-url>` against
  an integrated build; standalone `verify/smoke.mjs <url>` is also available in [verify/smoke.md](verify/smoke.md)).
  Browser checks require an existing browser harness and never install dependencies.
- Story dossiers: optional `stories` points to the host's file or directory. A file such as
  `research/sample.json` can use sibling `deck.json`; without it, dossier-only validation works and reports
  skipped band/deck checks. Discovery tries configured `stories`, `<deck>/stories`, then
  `<root>/.cracktro-work/stories`, skipping empty directories; a configured missing source still errors.
  `story/check.mjs --deck <deck>` also works without a host layout. Check its printed resolved sources;
  bundled examples are not host stories.
- Evidence and data refresh: need `refresh/` helpers and the repository from `refresh/repo.sh`.

Run `node <skill-dir>/scaffold.mjs --help` or `node <skill-dir>/story/check.mjs --help`
for usage and options (`-h` also works). Neither help command requires a repository or deck layout.

### Mine the audience

If `audience` is missing, blank or still an example, mine it from the consuming repository before
planning slides, even when `.github/cracktro.md` already exists. Do this without waiting for a user
answer. Inspect the repository's README, docs landing page, tutorials, examples and CONTRIBUTING
for intended readers, common tasks, and what the docs explain versus assume. Prefer any talk or event
brief found there over general product docs: product users are not always the deck's readers.
Use relevant issue or discussion questions when available to identify concepts that need explanation.
Do not infer expertise from contributor job titles, language choices or repository popularity.

Record a concise `audience` front-matter summary and an `## Audience` section using the template below:
roles or reader groups, their goal or decision, domain/product/tool familiarity, prerequisites to explain,
tone, and expected depth. Distinguish product users from this talk's readers. For mixed audiences, name
the primary group; keep the main story understandable to it and make specialist detail optional.
Cite repository `path:line` or public URLs for mined findings. Separate evidence from assumptions.
The user's explicit audience takes precedence over inferred signals.

Show the mined audience with a new layout proposal. When evidence is sparse, record a provisional
audience based on the strongest repository signals and state what remains unknown. If the repository
does not establish any prerequisites, assume no project-specific knowledge and label that an editorial
assumption, not a finding. Do not block on audience confirmation. Backfill the existing layout before
authoring or remaking slides; leave other layout settings alone. If `audience` is already set but its
supporting section is missing, mine that context without replacing the established audience.

## 5. Write `.github/cracktro.md`

Show `deck`, `url`, deployment and the mined audience. Get confirmation for a new layout's paths and
deployment before writing; an audience-only backfill does not require that gate. Reinstall the skill on demand; never
commit or vendor it. Gitignore `<skill-dir>` when inside the repository. For the `release` field, use the
reviewed immutable release tag from `<skill-dir>/SKILL.md` `metadata.github-ref`, without `refs/tags/`.
If the skill was not installed from a release, reinstall a release first.
Commit the scaffolded deck, including `runtime.js`, `pdf.js`, `debug.js`, `fonts/` and `README.md`; the page
loads the engine files, and the README (written only when missing) explains how to bootstrap a Cracktro update
without the installed skill. Record:

- Audience: `audience: <one-line reader, familiarity, goal, tone and depth summary>`, mined above.
  Keep the supporting evidence, prerequisites and assumptions in `## Audience`. This is agent-facing
  authoring context, not a runtime setting or a reason to weaken evidence or accessibility requirements.
- People: `people: mascots` (default; Mona and Ducky), or `people: github` only with author opt-in and
  consent for real logins/avatars.
- Engines: `engines: workflow` (default; declared engine), or `engines: random` for seeded diversity.
- Visualizations: `visualization: editorial` (default; clear, memorable, varied), `analytical` (quantitative
  precision, familiar encodings, little animation), or `experimental` (bespoke metaphors, SVG, data comics,
  cinematic transitions). Accuracy still applies. See `visual-language.md` §6.
- Voice (optional): `voice: <folder>` keeps the recorded voice track outside the deck; the scaffold copies it
  into `<deck>/voice/`. Default `<deck>/voice`. See `voice.md`.
- Staleness (optional): `staleness: <file.json>` overrides the slide staleness heuristics (half-life, weights,
  workflow budget). Defaults apply when omitted. See `staleness.md`.
- Share previews (optional): use the deployed deck's `url`, a short `social-title` and
  `social-description` based on the repository's public README or About text, and a
  `social-image` with `social-image-alt`. Prefer a public landscape PNG or JPEG
  (around 1200 × 630) that represents the deck and loads without authentication.
  Use absolute HTTPS URLs (HTTP also accepted), without credentials or fragments.
  Use only public text and URLs; never put secrets in metadata. Quote values
  containing `#` so they aren't read as comments.
  Scaffold writes the tags into new `index.html` files. It preserves existing deck
  HTML, so update the `<head>` on existing decks rather than rerunning scaffold
  to change their preview.
- Short link (optional): `short-url: <absolute HTTP(S) URL>` records an external short link that
  redirects to `url` (e.g. a `gh.io`, `aka.ms` or `bit.ly` link). Create and own it with that service;
  Cracktro never creates or checks the redirect. Scaffold writes `<link rel="shortlink" href="…">` and
  JSON-LD `sameAs` into new `index.html` files. The build (CLI, API, Vite, Astro, `--stage`) adds both
  to served and built pages of existing decks too, replacing any older `shortlink` tag and keeping other
  `sameAs` entries. The inserted tag follows the page's line endings, and source HTML is unchanged.
  Override per build with `--short-url URL` (API `shortUrl`). No credentials or fragments; use only public URLs.

`scaffold.mjs` and `build/layout.js` read front matter for docs build, voice and performance. One `key: value`
per line; filesystem paths relative to repository root.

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

Template paths and audience are examples; replace the audience with mined findings and set actual `release`. Remove unavailable optional
`tests` and `stories`. From repository root, run `node <skill-dir>/scaffold.mjs`: it creates a tutorial
at `deck` without replacing talk content. `--dir DIR` overrides `deck`; relative paths resolve from the
repository root, and the scaffold refuses any directory outside that root or the OS temp folder. `--minimal` creates a title, generated band header, one content
slide and finale instead; all scaffold modes write each starter slide as `<deck>/deck/<id>.js` with `scope: true`
(`--modular` remains accepted for compatibility, and `node <skill-dir>/split-deck.mjs` splits legacy monolithic
`deck.js` files into `<deck>/deck/<id>.js`). The tutorial and the `--scheme light` skeleton default to the GitHub
skin; the tutorial follows the viewer's colour preference in `--scheme auto`. `--scheme dark` starts the
tutorial in `night`, and `--minimal` with `--scheme auto` follows the
viewer's colour preference without a skin (see [themes](theme.md)). All modes seed missing captions once; host builds refresh served/emitted metadata,
not that source file. For static preview after edits, run `node <skill-dir>/scaffold.mjs --reading`
(see [slide metadata](slides.md#format)), `--sync-scripts` to sync `<script defer src="./deck/<id>.js">`
tags in `index.html` to `<slides>` order, or `--stage <out-dir>` to copy and refresh the deck into an
empty staging tree without touching tracked source files.

### Favicon and social card

New decks include an editable `favicon.svg` and `og.html` beside `index.html`.
The card starts with the deck title (or `social-title`), `social-description`,
bundled Mona Sans/Monaspace fonts, and the starter palette (light for
`--scheme light`, dark otherwise). Edit its text, CSS tokens and layout to match
your deck; the template does not follow later deck theme or title edits.
Scaffold never replaces these assets and does not add them or a favicon link
to existing talk HTML.

Every deck must configure a favicon. The starter `favicon.svg` is a
placeholder: replace it with one mined from the repository's theme (its own
favicons, `manifest.json` icons and `theme_color`, logo and the deck skin's
canvas and hero hue), following [Favicon](default-deck.md#5-build-the-branded-theme-and-synth)
in the Theme designer steps. For an existing deck without one, add
`favicon.svg` beside `index.html` and the
`<link rel="icon" href="./favicon.svg" type="image/svg+xml">` tag to its
`<head>` (and to `og.html` when present) yourself.

With the deck served by your recorded preview command, render the template:

```bash
node <skill-dir>/verify/social.mjs http://127.0.0.1:4329/cracktro/og.html --out <deck>/og.png
```

Use your actual deck URL path and repository-relative output path. The command
reuses `verify/shoot.mjs`'s browser tooling at exactly **1200 × 630**, waits for
fonts and images, and rejects overflowing content or failed assets. It requires
an existing optional Playwright install (`playwright`, `@playwright/test` or
`playwright-core`, also discovered globally including `@playwright/cli`) and its
Chromium browser, or `CHROME_PATH` pointing at an existing Chromium executable.
It installs nothing; see `node <skill-dir>/verify/shoot.mjs --help`.
It refuses to overwrite an existing output, including custom images; choose a
new `--out` path when iterating.

Rendering never edits layout or talk HTML. No image metadata is invented:
without a configured `social-image`, a new deck keeps a text-only Twitter card
and omits OG/Twitter image tags, even after rendering. Publish the PNG, confirm
its public absolute URL loads, then set `social-image` and `social-image-alt`
in the layout for future scaffolds. For the deck you already created, explicitly
update its `<head>` with that URL in `og:image` and `twitter:image`, matching
`og:image:alt` and `twitter:image:alt`, and `twitter:card=summary_large_image`.
An already configured `social-image` always wins; the generated template and
render command do not replace it. Never link to an unrendered or unpublished PNG.
Only the SVG favicon is scaffolded; raster touch icons are not generated.

## 6. Wire Pages publishing

After confirming layout and publishing, refresh the installed engine and captions/metadata from committed
talk sources. No AI, live data, voice generation or commits. Each runner uses
[`gh skill install`](https://cli.github.com/manual/gh_skill_install). Pin the layout `release`: the
reviewed immutable Cracktro release tag used to author the deck, replacing example `vX.Y.Z`. Cracktro
releases are immutable, so tags are safe pins; for Cracktro, do not use `--pin`, branches or commit SHAs.
Never silently replace local skill changes. The release must support `--validate-sources`; `v0.1.0` does
not, so upgrade the authoring skill and layout `release` first.

Runner needs GitHub CLI with preview `gh skill install` and public skill-repository access. `GH_TOKEN`
supplies the job's read-only `GITHUB_TOKEN`. `--force` replaces the runner's local install. If the deck
needs local skill modifications, publish and review them in a Cracktro release; pin that release instead.
Examples use GitHub.com artifact actions; check runner/action compatibility on GitHub Enterprise Server.

After adding or updating a GitHub Actions workflow for Cracktro, run the available
syntax and security checks from the consuming repository root:

```bash
actionlint
zizmor --offline --strict-collection .
poutine --disable-version-check --quiet --fail-on-violation analyze_local .
```

Fix findings from the workflow change. If any tool is unavailable, report it as
not run and continue with the other checks and normal deck verification.

### Existing publisher: extend it

Reuse the workflow, including `gh-pages` branch publishers. Add `prepare-cracktro` from below:
`ubuntu-slim`, `contents: read`, checkout credentials disabled, no publisher credentials or OIDC.
Replace its final `upload-pages-artifact` step with a **regular intermediate artifact** `cracktro-static`;
a second `github-pages` artifact makes `deploy-pages` fail. It must not depend on upload/deploy. Keep
existing host build and publisher runners.

```yaml
# Final prepare-cracktro step for an existing publisher.
- uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
  with:
    name: cracktro-static
    path: _cracktro-site
    if-no-files-found: error
```

Update the upload/publish job, not just `deploy-pages`:

1. Append `prepare-cracktro` to `needs`; preserve dependencies and conditions.
2. After host build and output cleanup, **before** Pages upload or branch publishing, download
   `cracktro-static` to the actual site output root. It contains `cracktro/`, yielding
   `<site-output>/cracktro/index.html`, not `<site-output>/cracktro/cracktro/`. Adapt staging and
   destination to the deck path relative to `serve`. Download overlays; it does not remove stale files.
   Clean/reconcile the output deck first without deleting host-owned files. Preserve other host files,
   `CNAME`, artifact name and deployment config.
3. Keep the Pages upload path or branch action's `publish_dir`/`folder` at the **combined** site root.
   Preserve deploy artifact/dependency wiring. A build job that uploads can depend on preparation;
   never add a reverse dependency or cycle.
4. Extend push filters for layout, deck, slides, workflow and other build inputs. Preserve host filters and
   triggers; adjust `paths-ignore` or job `if` gates that skip deck-only changes. Never mix `paths` with
   `paths-ignore` for one event, add `pull_request_target`, or deploy untrusted PR artifacts.

```yaml
# Insert after the site build, immediately before the existing upload/publish step.
- name: Merge prepared cracktro
  uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2
  with:
    name: cracktro-static
    path: website/output # Existing publisher's site output root, not its source folder.
```

If a reusable workflow hides upload, use its documented artifact/build hook or update the owning local
workflow. If inaccessible, report the blocker; do not silently add another publisher.

Both `actions/upload-artifact` and `actions/upload-pages-artifact` exclude hidden files by default.
Preserve required `.nojekyll`, `.well-known/`, etc. at every applicable upload, including the host artifact.
Enable `include-hidden-files: true` only after checking the entire upload for secrets and other private
files. Check branch-publisher hidden-file behavior separately. Artifact upload follows symlinks; the example
rejects links in deck sources and source paths. Copy assets as regular files; check host output separately.

### No publisher: create a workflow

Only if no Pages publisher exists, create `.github/workflows/cracktro-pages.yml`. Example:
`serve: website/static`, `deck: website/static/cracktro`, `slides: website/static/cracktro/slides.md`,
skill `.agents/skills/cracktro`, default branch `main`. **Replace the pin, paths and branch** from
discovery. Require source `index.html`, `deck.js` and slides before scaffolding; otherwise it may publish
a tutorial. The staging path must not already exist. For standalone `deck: cracktro`, use `serve: .`;
still stage at `_cracktro-site/cracktro`. To publish the deck itself as the Pages site root
(`https://OWNER.github.io/REPO/`), see [Deck at the site root](#deck-at-the-site-root).

The deck must be inside `serve`, or equal to it for a site-root deck. Never publish the repository root or
installed skill. Preserve any non-Pages host site; this workflow publishes only the static deck.
`ubuntu-slim` is a container runner with a 15-minute job limit; keep heavy host builds on existing runners.

If Pages serves a branch directly without a workflow, do not replace the site with a deck-only artifact or
silently change its source. Integrate existing content or obtain approval for a full-site-preserving migration.

```yaml
name: Publish cracktro to Pages

on:
  push:
    branches: [main] # Actual default branch.
    paths:
      - '.github/cracktro.md'
      - '.github/workflows/cracktro-pages.yml'
      - 'website/static/cracktro/**'
      # Include the slides path separately when it lives outside the deck.
  workflow_dispatch:

permissions: {}

concurrency:
  group: github-pages
  cancel-in-progress: false

jobs:
  prepare-cracktro:
    name: Prepare cracktro
    runs-on: ubuntu-slim
    permissions:
      contents: read # Check out the deck and layout.
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0
        with:
          node-version: '24.24.0'
      - name: Install pinned Cracktro skill
        env:
          GH_TOKEN: ${{ github.token }}
        run: |
          # Layout release: immutable tag that supports --validate-sources.
          gh skill install githubnext/cracktro skills/cracktro@vX.Y.Z \
            --agent universal --scope project --force </dev/null
      - name: Prepare cracktro
        run: |
          if [ -e _cracktro-site ] || [ -L _cracktro-site ]; then
            echo "::error::Cracktro staging path already exists; choose an empty path."
            exit 1
          fi
          node .agents/skills/cracktro/scaffold.mjs --validate-sources
          # This creates only missing starter assets; existing talk content stays intact.
          node .agents/skills/cracktro/scaffold.mjs
          node .agents/skills/cracktro/scaffold.mjs --reading
          mkdir -p _cracktro-site/cracktro
          cp -R website/static/cracktro/. _cracktro-site/cracktro/
          node .agents/skills/cracktro/build/cli.mjs --root . --out-dir _cracktro-site
      # Same-run artifact upload uses the runner token; no extra GITHUB_TOKEN scope.
      - uses: actions/upload-pages-artifact@fc324d3547104276b827a68afc52ff2a11cc49c9 # v5.0.0
        with:
          path: _cracktro-site

  deploy:
    name: Deploy Pages
    if: github.ref == 'refs/heads/main' # Actual default branch, including manual runs.
    needs: prepare-cracktro
    runs-on: ubuntu-slim
    permissions:
      pages: write # Create the Pages deployment.
      id-token: write # Verify the deployment comes from this workflow.
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@368f82528645a54fb793d4d04e342629a3f51346 # v5.0.1
```

For existing publishers, use the same `--validate-sources` check before scaffold; it checks required
deck files and rejects source symlinks. The layout's `slides` path may be outside the deck.

Set Pages source to **GitHub Actions** for a new artifact publisher, or report that an administrator must
enable it. Never switch an existing branch-based source without consent. Preserve custom-domain `CNAME`
in staging when needed. The example uploads only the deck; hidden files remain excluded unless reviewed
and enabled above. Only deploy gets `pages: write` and `id-token: write`; branch publishers retain their
existing narrowly scoped `contents: write` job.

Before finishing: run preparation locally; check combined output, expected relative URL, refreshed
captions/JSON-LD and relative assets. Run host workflow checks (e.g. actionlint). Verify a default-branch
deck-only push matches filters and reaches publishing. Record workflow, jobs, filters, Pages settings and
final URL in layout Deployment and Before publishing. Report unavailable settings/checks; a workflow alone
does not prove deployment.

### Deck at the site root

When the repository has no other Pages site and the deck should be the whole site, publish the deck
folder as the artifact's top level so `index.html` sits at the Pages root. Set `serve` equal to `deck`
(the layout `page` is then empty), and `url` to the site root:

```markdown
---
deck: cracktro
slides: cracktro/slides.md
serve: cracktro
url: https://OWNER.github.io/REPO/
---
```

Keep the deck in its own folder (`cracktro/`, `docs/`), never the repository root: everything under
`serve` is uploaded. A root deck replaces any existing Pages site, so use it only with the no-publisher
workflow above, or with approval to migrate a branch-published site. Preview with
`node <skill-dir>/serve.mjs`; it opens the deck at `/`.

In the workflow above, change the push `paths` to the deck folder and replace the **Prepare cracktro**
step with a site-root staging step. `--stage` copies the deck, refreshes engine files and metadata, and
builds into the empty staging folder with `index.html` at its top level:

```yaml
      - name: Prepare cracktro
        run: |
          node .agents/skills/cracktro/scaffold.mjs --validate-sources
          # Stages the deck itself as the site root: _cracktro-site/index.html.
          node .agents/skills/cracktro/scaffold.mjs --stage _cracktro-site
```

Keep `upload-pages-artifact` at `path: _cracktro-site`. The equivalent manual steps are
`cp -R cracktro/. _cracktro-site/` then `build/cli.mjs --root . --out-dir _cracktro-site`; the build CLI
and API also accept `--page /` (`page: "/"`) to enhance `<out-dir>/index.html` without a layout. A custom
domain's `CNAME` belongs in the deck folder so it reaches the artifact root. Relative engine, font and
voice URLs need no change; the deployment base (`/REPO/`) comes from `url`.

## Build integration

`build/` has no framework or third-party runtime dependency. Use the installed skill, not a drifting
vendored copy; this is not a published npm package. Host build copies static deck files; helpers enhance
served/emitted HTML and captions, never source HTML.

Every build environment installs the layout's `release` first. In CI, install before builds that import
`<skill-dir>` (Vite/Astro). Replace the example version with the layout release:

```yaml
- name: Install Cracktro skill
  run: gh skill install githubnext/cracktro skills/cracktro@vX.Y.Z --agent universal --force </dev/null
  env:
    GH_TOKEN: ${{ github.token }}
```

For the framework-neutral CLI, install outside the checkout with `--dir`:

```yaml
- name: Install Cracktro build tooling
  run: gh skill install githubnext/cracktro skills/cracktro@vX.Y.Z --dir "$RUNNER_TEMP/skills" --force </dev/null
  env:
    GH_TOKEN: ${{ github.token }}
- run: npm run build
- run: node "$RUNNER_TEMP/skills/cracktro/build/cli.mjs" --root . --out-dir dist
```

`--root` selects the consuming repository and its layout.

Local package: `npm install --save-dev ./path/to/build`. Import `cracktro-build`, `cracktro-build/vite`,
`cracktro-build/astro`, `cracktro-build/slides` or `cracktro-build/layout`; executable: `cracktro-build`.
Direct relative imports below need no package install.

Choose **one** adapter:

### Vite

```js
// vite.config.mjs — use the actual installed skill path.
import { defineConfig } from "vite";
import cracktro from "./.agents/skills/cracktro/build/vite.js";

export default defineConfig({
  root: "website",
  publicDir: "static",
  base: "/project/",
  build: { outDir: "output" },
  plugins: [cracktro()],
});
```

With `deck: website/static/cracktro`, this serves `/project/cracktro/` and enhances
`website/output/cracktro/index.html` and `captions.js`. Set layout `url` to the actual absolute URL,
including `/project/`. Deployment `base` is a URL prefix, not an output folder. The plugin honors resolved
Vite paths and finds the nearest host layout above Vite root, never the installed skill's layout.
For monorepos, use `cracktro({ root: "/path/to/repository" })`. `publicDir: false` is unsupported.

Dev middleware runs before Vite public files, handles GET/HEAD, redirects the bare deck path to its
trailing-slash URL (preserving queries), and refreshes slide metadata/captions. Restart after
layout/deployment changes. Build validates before output and against the emitted index, which must exist;
`build.write: false` is not a post-build target.

### Astro

Keep the Astro adapter; do not also install the Vite adapter for the same deck:

```js
import { defineConfig } from "astro/config";
import cracktroMetadata from "./.agents/skills/cracktro/build/integration.js";

export default defineConfig({
  site: "https://example.com",
  base: "/project/",
  integrations: [cracktroMetadata()],
});
```

Adjust import relative to config; set layout `serve` to Astro's actual `publicDir`. Astro `site`, `base`
and output directory determine page URL and location.

### Other static builds: CLI or JavaScript API

Run CLI **after** host build copies the deck to output:

```bash
npm run build
node .agents/skills/cracktro/build/cli.mjs --root . --out-dir website/output --base /project/
```

`--check` validates source without writing; `--help` lists flags. Filesystem arguments are relative to
`--root` (nearest layout above cwd, otherwise cwd, when omitted). `--site https://example.com` plus
`--base /project/` can derive an absolute URL without layout `url`.

CLI `--check`, normal builds and the build API automatically warn about stale source `captions.js`,
unknown `TOURS`/`BANDS` references, and tours that stop on band header slides (a listed header id, or
`bands` that bring headers into a tour of 10 stops or fewer; see `mechanics-ui.md` §Tours). Checks read static literals without evaluating deck code;
dynamic declarations are reported as uncheckable, not proven valid. The CLI also prints canonical
band → stable-ID order; confirm runtime order in preview when groups are dynamic.
These warnings do not fail a valid build. Source captions stay unchanged: use
`node <skill-dir>/scaffold.mjs --reading` to refresh them. API results expose `warnings` and `order`.

```js
import { createBuild, buildDeck } from "./.agents/skills/cracktro/build/index.js";

const options = {
  root: process.cwd(),
  publicDir: "website/static",
  deck: "website/static/cracktro",
  slides: "website/static/cracktro/slides.md",
  outDir: "website/output",
  base: "/project/",
  pageUrl: "https://example.com/project/cracktro/",
};
const build = createBuild(options);
await build.validate(); // { html, captions, slides }; no writes
const generated = await buildDeck(options);
// { html, captions, slides, indexFile, captionsFile }; absolute output paths
```

Explicit options need no layout. `createBuild()` returns resolved `config`, synchronous `render(html)`,
async `validate()` and `write(outDir?)`, plus Connect-compatible `middleware(req, res, next)`.
`createMiddleware(transformHtml)` accepts an async or sync `(html, req)` transform for dev HTML only.
`buildDeck(options)` means `createBuild(options).write()`. `build/index.js` also exports
`resolveBuildOptions` and existing parser/rendering/layout helpers; direct imports still work.

| Option | Default |
|---|---|
| `root` | Nearest layout above cwd, otherwise cwd |
| `publicDir` | Layout `serve`, otherwise `<root>/public` |
| `deck` | Layout `deck`, otherwise `<publicDir>/cracktro` |
| `slides` | Layout `slides`, otherwise `<deck>/slides.md` |
| `page` | Deck path relative to `publicDir`, with trailing slash |
| `base` | `/`; `./` is supported for relative Vite deployment |
| `outDir` | `<root>/dist` |
| `pageUrl` | Layout `url`, otherwise `site` + `base` + `page` |
| `site` | No default; an HTTP(S) origin for URL derivation |

Filesystem options accept absolute or `root`-relative paths. Vite supplies resolved public/output paths.
Explicit `page` selects served/emitted path and, without explicit `deck`, source under `<publicDir>/<page>`.
An HTTP(S) asset `base` uses its pathname for routing.

### Required metadata hooks

Source and emitted index each need exactly one JSON-LD script with
`"@type": "PresentationDigitalDocument"` and `url` exactly equal to `pageUrl`, plus one
`@slide-index-begin` / `@slide-index-end` pair in the agent-guide comment. Other JSON-LD/content stays.
Fresh scaffolds provide hooks but do not invent a missing layout URL; configure source JSON-LD/canonical URLs
before enabling an adapter. Do not minify away the marker comment.

Malformed slides, duplicate IDs, missing hooks or URL mismatches fail the build. API refuses source files as output.

## Runtime release bundle

For local runtime files without vendoring the skill, pin a release asset. Releases with runtime bundles,
such as `v0.1.0`, attach:

- `cracktro-runtime-vX.Y.Z.tar.gz`: reproducible runtime-only archive with GitHub build-provenance attestation.
- `SHA256SUMS`: the archive's SHA-256 in `sha256sum -c` format.

No top-level folder; paths match a scaffolded deck. Unpack directly into layout `deck`:

| Path | Contents |
|---|---|
| `runtime.js`, `runtime.d.ts` | Browser runtime, stamped with the release tag (`CracktroDeck.release`), and TypeScript declarations |
| `pdf.js` | PDF exporter, loaded by `runtime.js` from beside it |
| `debug.js` | Diagnostic logger, loaded by `runtime.js` only when debugging is requested |
| `brand-grid.js` | Opt-in Brand Grid engine (`window.CracktroBrandGrid`) |
| `sim.js` | Micro-simulator infrastructure (`window.CracktroSim`), idle until a slide attaches a simulator; see `simulator.md` |
| `pipeline.js` | [Discrete-event pipeline and workflow graphs](simulator-engineering.md#discrete-event-pipelines) (`CracktroSim.pipeline`, `--with pipeline` includes `sim`; `--with sim-demo` selects the same files); no page script tag. |
| `agents.js`, `dynamics.js`, `monte-carlo.js` | [Engineering simulations](simulator-engineering.md#engineering-lab): select `--with agents`, `--with dynamics` or `--with monte-carlo`. Each includes `sim`; load only `sim.js` on the page. |
| `population.js`, `monte-carlo.js`, `inference.js`, `bayes.js`, `regression.js`, `causal.js` | [Statistical experiments](simulator-statistics.md#statistics-lab): `--with statistics` copies all six [catalog workers](sim/catalog.md) and their shared host. For a smaller deck select names such as `--with population,inference`. Only load `sim.js` on the page. |
| `pde1d.js` | Declarative one-dimensional PDE worker model (`CracktroSim.pde1d`, `--with pde1d` includes `sim`); no page script tag. See [1D PDEs](simulator-pde.md#declarative-1d-pdes) |
| `physics2d.js` | Optional fixed-step 2D physics model for `sim.js` workers; see [2D physics](simulator-physics.md#2d-physics) |
| `knobs.js` | Hardware-style simulator controls (`window.CracktroKnobs`), loaded by `CracktroSim.knobs()` from beside `sim.js`; see `simulator.md` |
| `kinetic.js` | Kinetic code-storytelling scenes (`window.CracktroKinetic`); loaded by a `<script defer src="./kinetic.js">` tag after `runtime.js` in decks that use it; see `kinetic.md` |
| `plot.js` | Optional [CSS and SVG plot coordinates](data-stories.md#shared-coordinates-for-css-and-svg) (`window.CracktroPlot`, `--with plot`); load before slide scripts |
| `scenes.js` | Timed stepper cues (`window.CracktroScenes`); load after `runtime.js` for [timed steps](mechanics-steps.md#opt-in-per-step-emphasis) |
| `shaders.js` | Opt-in [WebGL slide layers](shaders.md); import from a slide or select `--with shaders`. |
| `room.js` | Live room presence pill and join dialog (`window.CracktroRoom`); loaded by a `<script src="./room.js">` tag after `runtime.js`, idle unless `serve.mjs --room` opened the deck; see `room.md` |
| `uas.js`, `uas-explorer.js`, `uas-modules.js` | UAS parser and replay model, explorer and built-in views; loaded by `#feature-uas-explorer` on entry; see `uas-explorer.md` |
| `graph.js`, `msagl.js`, `msagl-LICENSE.txt` | Graph viewer (`window.CracktroGraph`) and the vendored MSAGL layout engine its dedicated worker imports; loaded only by a slide that shows a graph; see `graph.md` |
| `assets/uas/` | The synthetic recording that slide replays |
| `assets/shaders/` | The factory burst fragment shader drawn by `#feature-shaders` |
| `fonts/` | Mona Sans and Monaspace Neon with their licences |
| `assets/avatars/` | Mona and Ducky mascots |
| `assets/github-skin/` | Artwork and attribution for the [GitHub slide templates](theme-skins.md#github-slide-templates) |
| `LICENSE` | Cracktro's MIT licence |
| `manifest.json` | `version`, `tag` and each file's `path`, `size`, `sha256` |

```bash
TAG=v0.1.0
gh release download "$TAG" --repo githubnext/cracktro --pattern 'cracktro-runtime-*' --pattern SHA256SUMS
sha256sum -c SHA256SUMS   # macOS: shasum -a 256 -c SHA256SUMS
gh attestation verify "cracktro-runtime-$TAG.tar.gz" --repo githubnext/cracktro
tar -xzf "cracktro-runtime-$TAG.tar.gz" -C website/static/cracktro
```

Pin archive SHA-256 in the host; do not trust downloaded `SHA256SUMS` alone. Bundle excludes talk files
(`index.html`, `deck.js`, slides, captions) and build helpers; use scaffold and `build/` for those.

## Host browser smoke test

If host already uses Playwright, adapt this template to its `baseURL`, integrated preview command and deck
path. Record the chosen file in optional layout `tests`; do not assume a universal spec location.
For TypeScript checks, include shipped `runtime.d.ts`.

```ts
import { expect, test } from "@playwright/test";

test("Cracktro renders its slide inventory", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/project/cracktro/"); // actual base + deck path
  await page.waitForFunction(() => !!window.CracktroDeck?.deck());
  const state = await page.evaluate(() =>
    window.CracktroDeck.deck().whenSettled({ timeout: 10000 })
  );
  const slides = await page.evaluate(() => window.CracktroDeck.deck().list());
  expect(state.settled).toBe(true);
  expect(slides.length).toBeGreaterThan(0);
  expect(slides.every(slide => !!slide.id)).toBe(true);
  expect(errors).toEqual([]);
});
```

Exclude browser tests from Vitest unit discovery (e.g. `**/*.spec.ts` only if exclusively browser tests).
When extending `test.exclude`, keep `configDefaults.exclude` from `vitest/config`; append that pattern and
the configured deck directory. Exclude installed copies (`.agents/**`, `.github/skills/**`) from host
lint/unit discovery: they contain skill Node tests, and Git ignores do not stop working-tree scans.
Add those paths and `<deck>/**` to each host linter, formatter, type checker and test runner's exclusions
(global ignores for ESLint); do not apply app-only rules to installed/generated code.
Host excludes must not disable the reusable skill's own tests.

### Optional screenshot verification

`node <skill-dir>/verify/shoot.mjs <deck-url> <slide-ids> --out screenshots` captures initial and consumed-step
frames; pass `--theme light` or `--theme dark` to set the browser color scheme before navigation, and capture both
when reviewing theme-dependent slides. See
[mechanics](mechanics-automation.md#settled-state-and-screenshot-automation). It needs an existing optional
`playwright`, `@playwright/test` or `playwright-core` installation (project, skill or global, including
`@playwright/cli`) and Chromium. Set `CHROME_PATH` to an existing executable when needed
(`playwright-core` requires it); `CHROME_PATH` alone does not provide the Playwright module.
The CLI installs nothing, and `--help` needs neither prerequisite. If unavailable, report screenshot
verification as not run; do not add dependencies merely for this optional check.

### Registry blocked or no local install

When `npm install` is blocked by registry policy, verify does not require installing
packages into the deck repository. If an existing reviewed install is available, point
it at the directory that contains `node_modules`:

```bash
export CRACKTRO_NODE_MODULES=/absolute/path/to/node_modules
node <skill-dir>/verify/shoot.mjs <deck-url> --out screenshots
```

For a one-off install outside the consuming repository, these are the exact optional
browser packages and pins used by Cracktro verification:

```bash
npm install --prefix /absolute/path/to/tools --no-save --package-lock=false \
  @playwright/cli@0.1.25 axe-core@4.11.1
export CRACKTRO_NODE_MODULES=/absolute/path/to/tools/node_modules
```

Static `scaffold --validate-sources`, build lint, and slides metadata checks do not need
these packages. Browser smoke, overflow, screenshots and axe checks are skipped or fail
closed when their existing Playwright/Chromium or axe dependencies are unavailable.

`shoot.mjs` (and the shared verification launch helper) uses Playwright's `chromium.launch()`,
which creates a fresh temporary user-data directory for every launch and removes it on browser
close or launch failure. This also applies when `CHROME_PATH` points to Chrome or Microsoft Edge:
use the full executable path (not a shell command), e.g. in PowerShell:

```powershell
$env:CHROME_PATH = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
```

An already-running personal browser does not share this profile. Verification closes its browser
in a `finally` block even when page setup, navigation or capture fails. Do not add `--user-data-dir`
to `CRACKTRO_SHOOT_CHROME_ARGS` or switch to a persistent personal profile; Playwright owns profile
isolation and cleanup. Other flags in that variable are whitespace-separated (not shell-quoted paths).
When invoking a browser directly instead of through these helpers, supply a unique temporary
`--user-data-dir` and remove it only after the browser exits, including on failure.
This isolation and cleanup was checked with real `CHROME_PATH` Chrome and Edge launches on macOS;
Windows browser launches have not been tested.

### Optional overflow verification

`node <skill-dir>/verify/overflow.mjs <deck-url> [ids] [--json <file>] [--tolerance <stage-px>]`
checks the initial frame and every consumed step for text/geometry outside the scaled stage,
obvious in-stage text collisions, including text covered by a higher-painted background box, and
text that bleeds out of the card, pill or panel that frames it.
Omit comma-separated stable `ids` to check all slides; overflow tolerance defaults to 1 unscaled stage pixel.
It uses the [same optional browser prerequisites](#optional-screenshot-verification) as `shoot.mjs`.
Exit codes: **0** fits, **1** overflow, text overlap or text bleed, **2** tool/browser/runtime failure.
Overlap reports name both elements and the build step; JSON lists them in `overlaps` separately
from overflow `findings`. The overlap check uses text rectangles and sampled browser hit tests
(which can miss `pointer-events: none` covers); it ignores small intersections and is not pixel-based.
Use `data-cracktro-overlap="ignore"` on an element or group for intentional layering;
it does not suppress stage overflow.

A bleed is visible text extending past the nearest ancestor with a background, border or
box-shadow, such as a wrapped caption spilling below a fixed-height card. JSON lists these in
`bleeds` with the text's `selector`, the framing `boxSelector` and per-edge `overflow` in stage px.
The search for a frame stops at an unframed absolute or fixed element, so deliberately placed
hanging labels are not reported, and text clipped by `overflow: hidden` is not a bleed. Line rects
are trimmed to the line box when `line-height` is tighter than the font. Fix a bleed by shortening
the text or letting the box grow; use `data-cracktro-bleed="ignore"` only for intentional effects.

Only intentional decoration may opt out with `data-cracktro-overflow="ignore"` on the element/group;
never apply it to text or a group containing meaningful content. The checker does not inspect canvas
pixels, filters, shadows, pseudo-elements or arbitrary clipping shapes, and does not replace visual review.
