---
keywords: semantic icons, icon packs, DevOps, CI/CD, architecture icons, logo, contact sheet, CracktroDeck.icons, Kubernetes, MCP
---

# Semantic icons

Name the component, not its artwork. Use `icon: "ci.runner"` on a graph node,
diagram card or sequence participant; change `state`, not `icon`, when work
finishes. Reuse that ID for a legend and the [3D transition](cracktro3d.md#spatial-icons).
Prefer a concrete mark (`dev.docker`) for a named product and a symbol
(`infra.container`) for its role. Keep ordinary steps plain. Use one optical
size per row, roughly the label height, with a gap of about a third of that
height. Never shorten a readable label to fit decoration.

## Discover and preview

From the skill directory, `node icons/gallery.mjs`, then open
[gallery.html](icons/gallery.html) locally. Search by concept, compare light
and dark skins, and switch between branded and symbolic views. The
[four graph examples](icons/gallery.mjs) cover GitHub Actions, Kubernetes,
an isolated agent with MCP and safe outputs, and incident response.
The [hybrid walkthrough](cracktro3d.md#spatial-icons) follows a write in 2D and 3D.

For agent discovery without a browser, use [catalog.json](icons/catalog.json)
or `node --input-type=module -e 'import icons from "./icons/registry.js"; console.log(icons.search("deployment"))'`.
Namespaces: `git`, `ci`, `cd`, `infra`, `data`, `security`, `observability`,
`cloud`, `dev`, `agent`, `aw`, `people`. Each entry has an ID, description,
keywords, aliases, optional symbolic fallback and a key into `assets`.
The key prefix identifies its license, notice and pinned URL in `sources`.

## Authoring

```js
const { icons, h, card } = CracktroDeck;
const runner = { id: "runner", label: "Linux runner", icon: "ci.runner", state: "running" };
const badge = icons.svg(runner.icon, { size: 26, state: runner.state });
const panel = card("Build", runner.label, badge, " Running tests");
const legend = h("span", {}, icons.svg("agent.mcp", { label: "" }), " MCP gateway");
const callout = h("aside", {}, icons.svg("security.firewall", { label: "" }), " Egress is filtered");
```

- `icons.resolve("git.pr")` returns the canonical entry or `null`.
  `icons.describe("agent.mcp")` throws with alternatives on a miss.
  `icons.list("security")` and `icons.search("deployment")` return entries.
- `icons.svg(id, {size, color, label, mode, state})` returns an SVG element,
  24 px by default. `color` defaults to `currentColor`. Omit `label` to
  announce the description and state; use `label: ""` beside equivalent text.
  Include important state changes in captions and reading equivalents.
- `icons.draw(ctx, id, x, y, size, {color, mode, state})` paints from the
  top left. Pass a resolved canvas color, not a CSS variable. For a centered
  SVG group, `CracktroDeck.aw.icon(id, cx, cy, size, fill)` still works.
  Use the helpers instead of filling raw `aw.icons` paths: new artwork can
  include multiple colors, strokes, transforms or a symbolic substitute.
- `mode` (`iconMode` on nodes) defaults to `branded`: preserve product
  colors and inherit ink for generic symbols. `symbolic` uses monochrome
  concepts instead of recoloring logos. `spatial` retains original paint
  on a textured plane. `state` adds an outlined badge for `running`,
  `pending`, `success`, `failure`, `blocked` or `skipped`. Only the running
  SVG badge pulses briefly; reduced motion, canvas and exported frames are static.

## Delivery and refresh

Scaffold again after adding icons. Literal IDs in `index.html`, `deck.js`
and `deck/*.js` select assets, aliases and required fallbacks. Shared builds
take the union once per runtime. A literal `icons.list("ci")` selects the
namespace. Runtime discovery covers **only bundled icons** and legacy names.
For external JSON, packed layouts or computed names, declare one pack per
source comment, e.g. `// cracktro-icons: security`, or list individual IDs
in deck code. Reserve `// cracktro-icons: all` for galleries.
For a source-only page run `node icons/bundle.mjs marks.js ci.runner dev.docker`
and load `marks.js` before `engine/runtime.js`. No runtime icon downloads.
The bundle escapes markup and line separators in catalog data without
changing the attribution text.

The optional `cloud.aws`, `cloud.azure` and `cloud.gcp` namespaces map
compute, storage and Kubernetes services to neutral symbols. They do **not**
redistribute official [AWS](https://aws.amazon.com/architecture/icons/),
[Azure](https://learn.microsoft.com/en-us/azure/architecture/icons/) or
[Google Cloud](https://cloud.google.com/icons) artwork. Permission for a
diagram is not necessarily permission to redistribute a reusable library.
Use product marks only to identify the product, respect current trademark
rules, and don't imply endorsement.

`node icons/refresh.mjs` uses Node and `tar` to refresh the reviewed
[selection](icons/selection.txt) from digest-pinned Iconify packages and
Kubernetes community SVGs. No package installation or Python is required.
Review licenses, colors, geometry and digests before updating
`icons/sources.lock.json`; refresh fails on changed bytes. Keep notices in
redistributed material, including standalone SVGs copied outside the deck.
Use `node --test icons/icons.test.mjs` and inspect the gallery after changes.
