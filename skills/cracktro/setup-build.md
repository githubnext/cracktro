---
keywords: build integration, runtime bundle, release archive, CI, installation, offline staging, JSON metadata
---

# Setup: build integration and runtime bundle

## Build integration

- Use installed `build/`, not npm or vendored copies. Copy static files.
  Enhance served/emitted HTML and captions only.
- [Shared runtime](setup-layout.md#5-write-githubcracktromd): preserve relative paths.
  CLI/Vite/Astro check ontology assets at published runtime, not consumer decks.
- [Bibliography](bibliography.md): include offline `references/` beside slide list.
  Publish generated metadata and approved assets only. Keep Markdown and acquisition
  sidecars private. Run `bibliography.mjs check --published DIR` on final deck, not parent site.
- [Localization](localization.md): include `localization.json` and its language resources.
  Builds embed per-language position corrections; the browser refines them using measured text.
- Install layout `release` before build and Vite/Astro imports:

```yaml
- name: Install Cracktro skill
  run: gh skill install githubnext/cracktro skills/cracktro@vX.Y.Z --agent universal --force </dev/null
  env:
    GH_TOKEN: ${{ github.token }}
```

CLI: install outside checkout via `--dir`. Select host layout via `--root`:

```yaml
- name: Install Cracktro build tooling
  run: gh skill install githubnext/cracktro skills/cracktro@vX.Y.Z --dir "$RUNNER_TEMP/skills" --force </dev/null
  env:
    GH_TOKEN: ${{ github.token }}
- run: npm run build
- run: node "$RUNNER_TEMP/skills/cracktro/build/cli.mjs" --root . --out-dir dist
```

Optional local package: `npm install --save-dev ./path/to/build`, then import `cracktro-build`,
`cracktro-build/vite`, `cracktro-build/astro`, `cracktro-build/slides` or `cracktro-build/layout`
(executable `cracktro-build`). Relative imports below need no install.

Choose **one** adapter.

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

- `deck: website/static/cracktro`: serves `/project/cracktro/`, enhances
  `website/output/cracktro/index.html` and `captions.js`. Include `/project/` in `url`.
  `base` = URL prefix, not folder.
- Resolved Vite paths, nearest host layout above Vite root. Monorepo:
  `cracktro({ root: "/path/to/repository" })`. No `publicDir: false`.
- Dev GET/HEAD before public files: add trailing slash, keep query, refresh metadata/captions.
  Restart after layout/deployment changes.
- Build validates before output and against emitted index. Index required; no `build.write: false`.

### Astro

Use instead of (never with) the Vite adapter for the same deck:

```js
import { defineConfig } from "astro/config";
import cracktroMetadata from "./.agents/skills/cracktro/build/integration.js";

export default defineConfig({
  site: "https://example.com",
  base: "/project/",
  integrations: [cracktroMetadata()],
});
```

Adjust the import relative to the config; set layout `serve` to Astro's actual `publicDir`. Astro `site`,
`base` and output directory determine the page URL and location.

### Other static builds: CLI or JavaScript API

Run the CLI **after** the host build copies the deck to output:

```bash
npm run build
node .agents/skills/cracktro/build/cli.mjs --root . --out-dir website/output --base /project/
```

- `--check` validates without writing; `--help` lists flags. Paths are relative to `--root` (default: nearest
  layout above cwd, else cwd). `--site https://example.com --base /project/` derives a URL without layout `url`.
- `--check`, builds and the API warn (without failing) about stale source `captions.json` or legacy `captions.js`, unknown
  `TOURS`/`BANDS` references, and tours stopping on band headers (a listed header id, or `bands` pulling
  headers into a tour of ≤10 stops; see `mechanics-ui.md` §Tours). Checks read static literals without
  evaluating deck code; dynamic declarations are reported uncheckable, not valid.
- The CLI prints canonical band → stable-ID order; confirm runtime order in preview when groups are dynamic.
  API results expose `warnings` and `order`. Refresh source captions with `node <skill-dir>/scaffold.mjs --reading`.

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

- Explicit options need no layout. `createBuild()` returns resolved `config`, sync `render(html)`, async
  `validate()` and `write(outDir?)`, and Connect-compatible `middleware(req, res, next)`.
- `createMiddleware(transformHtml)` takes a sync or async `(html, req)` transform for dev HTML only.
  `buildDeck(options)` = `createBuild(options).write()`. `build/index.js` also exports `resolveBuildOptions`
  and the parser/rendering/layout helpers.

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
| `offline` | `false`; for an unpublished standalone copy only, [stage with `--offline`](verify/smoke.md#standalone-archive-handoff) |

Filesystem options accept absolute or `root`-relative paths. Explicit `page` selects the served/emitted path
and, without explicit `deck`, the source under `<publicDir>/<page>`. An HTTP(S) `base` routes by its pathname.
Offline staging rejects any source `<link>` whose whitespace-separated `rel` tokens include `canonical` or
`shortlink`, including when either token follows another relation. It accepts normal spaces and line breaks
between attributes.

### Required metadata hooks

- Source and emitted index each need exactly one JSON-LD script with `"@type": "PresentationDigitalDocument"`
  and `url` exactly equal to `pageUrl`, plus one `@slide-index-begin` / `@slide-index-end` pair in the
  agent-guide comment. Other JSON-LD/content stays.
- Fresh scaffolds provide hooks but never invent a layout URL: configure source JSON-LD/canonical URLs before
  enabling an adapter. Do not minify away the marker comment.
- Malformed slides, duplicate IDs, missing hooks or URL mismatches fail the build. The API refuses source
  files as output.

For a handwritten `index.html` without a starter, put these hooks in `<head>`, replacing the example
URL with the exact deck URL. Keep the markers on separate lines. `scaffold.mjs --stage dist` checks
the hooks before creating `dist`, so after fixing a hook error you can retry the same command.

```html
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"PresentationDigitalDocument","url":"https://example.org/talk/"}
</script>
<!--
@slide-index-begin
@slide-index-end
-->
```

## Runtime release bundle

For local runtime files without vendoring the skill, pin a release asset. Releases with runtime bundles (e.g. `v0.1.0`) attach:

- `cracktro-runtime-vX.Y.Z.tar.gz`: reproducible runtime-only archive with build-provenance attestation.
- `SHA256SUMS`: its SHA-256 in `sha256sum -c` format.

No top-level folder; unpack directly into layout `deck` (paths match a scaffolded deck):

| Path | Contents |
|---|---|
| `runtime.js`, `runtime.d.ts` | Browser runtime, stamped with the release tag (`CracktroDeck.release`), and TypeScript declarations |
| `reactive.js`, `reactive.d.ts` | [Reactive UI](reactive.md) signals, scopes and DOM reconciler (`CracktroReactive`, ES module exports and TypeScript declarations) |
| `animation.js`, `operators/`, `worker/` | [Animation graph](animation-graph.md) compiler, registered operators and sampling worker. Refresh together with the runtime. |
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
| `kinetic.js` | Kinetic code-storytelling scenes (`window.CracktroKinetic`); loaded by a `<script type="module" src="./kinetic.js">` tag after `runtime.js` in decks that use it; see `kinetic.md` |
| `plot.js` | Optional [CSS and SVG plot coordinates](data-story-apis.md#shared-coordinates-for-css-and-svg) (`window.CracktroPlot`, `--with plot`); load before slide scripts |
| `sketch.js`, `sketch-*.js` | [Computational sketches](sketch.md): `CracktroSketch`, `graph.sketch` or `--with sketch`. Rename any authored `sketch.js` before installing the host. Load only `sketch.js` as a module after the runtime and before deferred slides. |
| `viz.js`, `viz-worker.js`, `viz-*.js` | [Visualization engines](visualization-engines.md). Literal `CracktroViz.story`/`compute`/`transform`/`mount` and `graph.viz` select Web Worker modules. Load only `viz.js` on the page. Rename any authored `viz.js` before installing the host at the same path. Force indirect choices with `--with viz-plot,viz-matrix` etc.; `--with dynamics` remains the stock simulator. |
| `phase.js`, `phase-*.js`, `phase*.d.ts` | [Dynamical systems](dynamics.md): `CracktroDynamics` or `--with phase` installs the numerical, model, observation, rendering and playback scripts, `sim` and `plot`. The batch and simulator workers are not page scripts. Add `3d` for a native scene. |
| `scenes.js` | Timed stepper cues (`window.CracktroScenes`); load after `runtime.js` for [timed steps](mechanics-steps.md#opt-in-per-step-emphasis) |
| `shaders.js` | [Shader layers](shaders.md): `CracktroDeck.shader`, direct import or `--with shaders`. Both shader and 3D modules use `shader-program.js`; graph and preset modules load on demand. |
| `cracktro3d.js` | [WebGL2 scenes](cracktro3d.md). Loads on entry. Detected: `scene3D`, `Cracktro3D`. Force: `--with 3d`. |
| `cracktrocad.js`, `cracktrocad.d.ts` | [Parametric CAD models](cracktrocad.md) for `scene3D: { cad }`. Loads on entry, includes `3d` and the Sketch annotation files. Detected: `cad` with `scene3D`, `CracktroCAD`. Force: `--with cad`. |
| `voxels.js`, `voxel-*.js`, `assets/voxels/` | [Sparse voxel volumes](voxels.md). `--with voxels` includes `3d`, the worker and shader files. Detected: `CracktroVoxels`, `voxels.js`, `visual: "voxels"`. Load only `voxels.js` as a module after `runtime.js` and before deferred slides. |
| `art-direction.js`, `art-direction.d.ts` | [Role-first compiler](art-direction.md). Detected: `CracktroArt`, `art-direction.js`. For volume marks use `--with art-direction,voxels`. |
| `room.js` | Live room presence pill and join dialog (`window.CracktroRoom`); loaded by a `<script type="module" src="./room.js">` tag after `runtime.js`, idle unless `serve.mjs --room` opened the deck; see `room.md` |
| `uas.js`, `uas-explorer.js`, `uas-modules.js` | UAS parser and replay model, explorer and built-in views; loaded by `#feature-uas-explorer` on entry; see `uas-explorer.md` |
| `graph.js`, `msagl.js`, `msagl-LICENSE.txt` | Graph viewer (`window.CracktroGraph`) and the vendored MSAGL layout engine its dedicated worker imports; loaded only by a slide that shows a graph; see `graph.md` |
| `assets/uas/` | The synthetic recording that slide replays |
| `assets/shaders/` | The `#feature-shaders` factory burst fragment and the `#relief` vertex/fragment pair, selected independently |
| `fonts/` | Mona Sans and Monaspace Neon with their licences |
| `assets/avatars/` | Mona and Ducky mascots and the RepoTown resident portraits |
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

- Pin the archive SHA-256 in the host; never trust the downloaded `SHA256SUMS` alone.
- The bundle excludes talk files (`index.html`, `deck.js`, slides, captions) and build helpers; use scaffold
  and `build/` for those.
