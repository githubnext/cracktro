---
keywords: workspaces, workspace.mjs, Cracktro.md, shared runtime, gallery routes, GitHub Pages, local-only, migration, upgrade, Brand Grid
---

# One repository, independent presentations

Check for `cracktro.workspace.json` **before** standalone setup. Use one
[installed skill](setup-install.md) from a reviewed immutable release that
contains `workspace.mjs`. Run these commands at the host root. No bundler or
package install. For existing decks, [migrate](#migrate) instead of `init`.

```sh
ws=.agents/skills/cracktro/workspace.mjs
node "$ws" init
node "$ws" add talks/field-notes
node "$ws" list
node "$ws" scaffold talks/field-notes
node "$ws" preview talks/field-notes --port 4329
```

Alternatively create `talks/field-notes/Cracktro.md`, even an empty file.
No registration. `scaffold` without a path prepares all members. Edit the
member's `public/deck.js`, `public/deck/<id>.js`, `slides.md` and `slides/`
together. Reruns retain authored files. For example, refresh slide tags and
captions with `node <skill-dir>/scaffold.mjs --root talks/field-notes --sync-scripts --reading`.
Never use standalone `--dir`, `--stage`, `--runtime-only` or `update.mjs` here.

```sh
node "$ws" validate
node "$ws" preview
node "$ws" build --url https://owner.github.io/project/
```

For large decks, add [`--thumbnails`](mechanics-spatial.md#responsive-thumbnails-for-large-decks)
to `build` to publish responsive spatial previews and a search index. This
optional build runs the decks in Chromium and requires Playwright. To
recapture every slide even when the sources haven't changed, run
`node "$ws" thumbnails`. This replaces the assembled site in
`.cracktro-output/site` without editing source decks or deploying it.
Use `build --thumbnails` for subsequent incremental builds; plain `build`
produces a site without generated thumbnails.
Run `node "$ws" thumbnails --check` to list decks with missing, changed or
outdated output without opening a browser. It exits nonzero if the inputs
or generated files differ from the last thumbnail build. Changes to the
bundled icon catalog, registry or bundler also invalidate previews.

Preview serves a snapshot of just the staged site on loopback. Stop with
Ctrl+C and rerun after edits. Preview, validation and CI can seed a missing
starter temporarily; run `scaffold` to materialize it for editing. A partial
deck missing its script or slide list fails rather than silently reverting
to starter content. Only thumbnail generation executes decks during the build.

## Workspace settings

`init` writes only the installed `release` in `cracktro.workspace.json`.
Optional settings, with an illustrative tag:

```json
{
  "release": "v1.2.3",
  "roots": ["talks", "demos"],
  "shared": "cracktro-shared",
  "resources": ["studio/brand.css", "studio/kit.js", "studio/toolbar.js"],
  "assets": ["studio/mark.svg"],
  "url": "https://owner.github.io/project/",
  "gallery": {
    "title": "Field notes",
    "description": "Short talks from the lab",
    "style": "studio/brand.css",
    "github": "https://github.com/owner/project"
  }
}
```

Discovery walks `roots` (default `["."]`) in the repository. It stops at a
member, nested workspace, Git checkout or package (`package.json`, `Cargo.toml`,
`pyproject.toml`). It skips the shared directory, hidden directories, build
outputs, dependencies and symlink directories. A root legacy layout can
coexist with nested members outside its public deck. Narrow `roots` around
unrelated source trees. Use URL-safe path segments (letters, numbers, dash,
underscore, internal periods). Keep presentations, shared files and output
separate. No symlinks in published inputs.

Member `Cracktro.md` uses the existing [layout front matter](setup-layout.md):

```markdown
---
title: A quieter night
description: How one team reduced noisy alerts.
category: Operations
tags: monitoring, reliability
thumbnail: images/cover.png
page: talks/night
resources: -studio/toolbar.js, lab/chart.js
assets: lab/data.json
---

# Audience

On-call engineers who already know the service.
```

`deck` defaults to `public`, `slides` to `slides.md`. Paths are member-relative.
Keep narrative, storyboard, bands, stories, configuration, voice, local assets
and data here. Record the [creative contract](creative-direction.md#hand-off-to-production)
in this layout, not at the workspace root. `release`, `version` and `runtime`
cannot be set by a member.
`page` defaults to the member directory relative to the workspace. Set it to
retain a URL after a move. Overlapping pages and `runtime/` or `shared/` are
reserved. To keep one presentation at the site root, give it `page: /` and
set `gallery.page` to a separate path such as `gallery`. A root layout is
discovered even when `roots` limits the search for nested members.
Gallery title falls back to `social-title`, the first H1, then
directory name. Description falls back to `social-description`, the
presentation's JSON-LD description, then `<meta name="description">`; thumbnail to
`og.png`. `tags` (or `labels`, comma-separated) render as clickable label
filters alongside the gallery search bar, which matches title, description,
category and labels. `gallery: off` hides the card, **not** the public page.
For a local-only member, set `pages: off` in its layout (default `on`).
`build` and `thumbnails` omit its page, assets and gallery card. It remains
available to `list`, `validate` and `preview`. Omitting `url` does not opt out.
Set `gallery.github` to a repository URL to add an accessible GitHub logo
button in the landing-page header. Add `gallery.external` as an array of
objects (`title`, `url`, optional `description`, `category`, `repo`,
`thumbnail`, and `tags` or `labels`) to showcase Cracktro presentations hosted
in other repositories alongside local talks. External entries require `http(s)`
URLs, accept either an `http(s)` thumbnail URL or a path inside `shared`, and
participate in search and label filtering; `repo` (`owner/repo` or a repository
URL) renders a source link and is searchable.

Prefer a separate public directory. For existing in-place decks (`deck: .`),
use `publish: none` for the standard deck files alone or `publish: images,
references, slides` to also ship those reviewed top-level entries. Without
`publish`, the deck directory is public except hidden files, build outputs,
authoring metadata and the compiler's excluded sources.

## Reuse before authoring

Read repository instructions and run [addon discovery](addons.md) once at
the workspace root. Pass the selected recipes, member and shared dependencies
to child authors. Prefer an existing kit or skin. Default to a local change;
before changing a shared file, check every inheriting member, including hidden
ones, and run `validate` plus affected browser previews.

- `cracktro-shared/` is **all public**. Keep instructions, evidence, recipes
  and secrets outside it. Use paths such as `studio/kit.js` as resource IDs
  and one matching browser namespace such as `window.Studio`.
- Start with ordered workspace `resources` and `assets`. Each member can
  append comma-separated names or subtract with `-name`. Duplicates within
  a list load once. A file at `<deck>/resources/<name>` shadows exactly that
  shared file for one talk. No engine replacement. Missing inputs fail.
- Reviewed `resources` scripts run deferred after the engine and before the
  first slide/deck script. Stylesheets load in list order. Use existing
  `create({ skins, themes, kit })`, slide templates, animation graph operators,
  shader/material/geometry APIs and `registerToolbarButton`, not engine edits.
  Spread local skin or kit entries last. See the [example kit](workspace/fixtures/observatory/cracktro-shared/instrument.js).
- Declare passive dependencies (including relative CSS fonts, images,
  simulator model files, shader data and icons) in `assets`. These are not
  executed as page scripts. Resolve a selected file via
  `document.querySelector('link[data-cracktro-resource="studio/mark.svg"]').href`.
  Relative references inside CSS resolve beside that CSS; override the CSS
  too to rebase those references. Use existing [simulator](simulator.md)
  and worker contracts. Never import a participant-supplied URL.

## Skin the landing page

Set `gallery.style` to a stylesheet relative to the shared directory. It loads
after the gallery defaults and applies only to the landing page unless also
listed in `resources`. The blueprint grid and soft glows use `--accent` by
default, shifting color and line geometry as the viewer scrolls down while
respecting reduced motion. The grid turns once every six minutes and stays still
with reduced motion. No deck runtime is needed; gallery search and label filters
hide cleanly when JavaScript is disabled.

```css
:root { --paper: #10152a; --ink: #f4f3ff; --card: #1d2541; --accent: #8fddd7; }
.gallery-backdrop { --gallery-grid: #b8a4ff; --gallery-period: 480s; }
```

For a flat background, use `.gallery-backdrop { display: none; }`. See the
[observatory skin](workspace/fixtures/observatory/cracktro-shared/night.css).

## Publish

For a dedicated Pages site, set Pages source to **GitHub Actions**. Commit
the config, authoring sources, shared files, ignore rules and generated
`.github/workflows/cracktro-pages.yml`. Never commit the installed skill,
`.cracktro-output/` or temporary `.cracktro-stage-*` directories.
Rerun `init` to refresh the managed workflow. Preserve a mixed host site:
do not retire its publisher or deploy a gallery-only artifact over it.
If the repository already maintains its own single-job workspace publisher,
set `"workflow": "pages.yml"` to its filename in `.github/workflows/`.
Cracktro checks that it exists and leaves its contents under host control;
additional Pages publishers still block setup.

One default-branch job installs the config tag, obtains the Pages base URL,
restores the validated page cache, builds and uploads **only** the complete
`.cracktro-output/site/` and deploys it. Manual dispatch uses the same guard.
`--url` overrides workspace `url`; explicit member `url` wins and must match
authored JSON-LD. Without a base, local builds use `http://localhost/`.
Relative runtime and asset links work under a Pages project prefix.

Every build rediscovers members and recomputes the optional engine union.
Content hashes include the release, engine bytes, layout, deck, slides,
references, voice and declared dependencies. A cache hit also requires
matching staged bytes. A fresh tree includes hits, never removed pages;
the gallery and public shared tree are refreshed every time. `validate`
and `upgrade` bypass cache. Build checks cover sources, script syntax,
local scripts referenced by the page, staged script paths and the existing
deck/metadata compiler. They do not
replace browser checks of custom JavaScript. A failure before deployment
leaves the previous Pages deployment in place.
Validation and upgrade also flag the shipped ESM Brand Grid when its deck-local
`brand-grid.js` is still loaded by a classic script tag. Use
`node <skill-dir>/brand-grid/upgrade.mjs --write <member-deck-dir>` to add
`type="module"` to those tags, then rerun validation. Custom Brand Grid files
and unrelated scripts are not rewritten.

## Migrate

1. Start from a clean, backed-up revision. Review each existing
   `.github/cracktro.md`, public URL, `serve`, runtime owner and publisher.
   Without the workspace config standalone behavior is unchanged.
2. Install the reviewed target release. Run `node "$ws" migrate`. Existing
   publishers block setup. For each reviewed **deck-only** publisher repeat
   `--retire old-pages.yml` in that command. Originals move under
   `.github/cracktro/retired/`. Do not retire unrelated publishing work.
3. Migration validates before switching, strips local pins/runtime paths,
   relinks HTML and removes verified engine copies, not divergent custom
   files. Keep legacy layouts in place. The root deck retains its path
   under `serve`; nested talks default to their workspace path. Set `page`
   for other aliases. For a site-root URL, set `page: /` and configure
   `gallery.page` before migration. Move any public deck whose source
   directory is the repository root into its own folder first.
4. Rerun migration, inspect the diff, preview all talks and verify old links.
   Commit together. To undo, revert that revision, restore the prior skill
   and redeploy the previous publisher.

## Upgrade and rollback

Read [release changes](update.md) for every member. Install the reviewed
target with [setup-install.md](setup-install.md), then run its
`node "$ws" upgrade`. It stages and checks **every** member before replacing
the output and pin. If validation fails, reinstall the old config tag;
the old pin and publication are still active. On success review browser
previews and commit the config and managed workflow together. Roll back by
reverting that change, reinstalling the old tag and rebuilding all talks.

## This repository

Only the upstream engine repository uses `"source": "skills/cracktro"` instead
of `release`. Pages checks out the triggering `main` revision once for the tooling,
engine and demos so breaking changes ship together. The runtime reports
`unversioned`, never a release tag. Installed workspaces reject `source` and
require a reviewed immutable tag. The upstream root
`starter: tutorial` rebuilds the tutorial from the skill in temporary storage,
not from generated files. The workspace `runtime: "demo"` identifies the
existing deck that owns the in-place development engine, not a second pin.
The gallery is served at `/` and the tutorial at `/demo/`, relative to the
Pages project prefix. The other demos remain under `/demos/`.
Use `node skills/cracktro/workspace.mjs preview` to try checkout
changes, adding `.` for the starter or `demos/attention` for one demo.
For a production rehearsal, run
`node .github/scripts/pages-demos.mjs` from the repository root. This
repository's Pages build regenerates stale thumbnails with Chromium.
Do not commit generated thumbnails.

## Try the example

From this source checkout (no installed release), run
`node skills/cracktro/workspace.mjs preview --source --root skills/cracktro/workspace/fixtures/observatory`.
The [observatory](workspace/fixtures/observatory) shares one night skin,
plate component and gallery toolbar extension across three independent
talks. `--source` is only for unversioned local preview, never publication.
To use the fixture in a new repository, copy its contents, install a release
containing workspace support and run `upgrade` to replace the example pin.
