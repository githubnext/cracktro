---
keywords: slide files, band headers, columns, stable ids, sync-scripts, content loaders, deck.js, ES modules, svgLabel, rangeInput
---

# Cracktro mechanics: slides, bands and ids

Part of [Cracktro deck mechanics](mechanics.md).

## Slide files

Load `.js` files with `<script type="module" src="..."></script>` in order:
runtime, optional engines and data, slide files, then `deck.js`. Modules defer
automatically. Use `import.meta.url` for sibling assets; top-level bindings
are local to the module. Each slide file registers one slide before `deck.js` runs:

```js
// deck/title.js
window.CracktroDeck.slide({
  id: "title",
  scope: true, // optional; scopes selectors and prefixes keyframe names
  css: `.ti-logo { width: 64px; }`, // optional; appended after create({ css })
  build: ({ h, uid, url, brand }) => {
    const gradId = uid("glow"); // "cr-title-glow" (scoped SVG <defs> id)
    return { group: "intro", el: h("div", { class: "ti-logo" }, brand), /* fill: url("glow") */ };
  },
});
```

- The built-in `h` and `s` take an attributes object before children. Use `h("span", {}, "Text")`,
  not `null` or a class string in the second slot. `s` is the SVG builder:
  `build: ({ h, s }) => h("figure", {}, s("svg", { viewBox: "0 0 100 40" }, s("rect", { width: 10, height: 40 })))`.
  `h("svg", ...)` creates an HTML element in the wrong namespace, and no `svg` service exists.
- `index.html` loads `runtime.js`, then one `<script type="module" src="./deck/<id>.js">`
  per slide in slide-list order, then `deck.js`. A file the page does not load
  is not in the deck; the scaffold warns about unloaded files and tags naming
  missing files.
- After adding, removing or reordering slides in `<slides>`, run
  `node <skill-dir>/scaffold.mjs --sync-scripts` to rewrite the tags in
  canonical order. Sync skips unlisted files that exactly match a shipped starter
  slide, but never deletes them. Review and remove retired `.js` and `.md` sources
  yourself: lint still checks slide files. Other unlisted scripts (including edited
  starters and helpers) still load after the listed slides.
- One slide per file: `scaffold.mjs` (including `--minimal` and
  `--scheme light`) generates this layout and `build/cli.mjs --lint` enforces it
  (`deck/one-file-per-slide`).
- Split a monolithic `deck.js` or multi-slide `deck/*.js` with
  `node <skill-dir>/split-deck.mjs` (or `build/cli.mjs --split`); preview with
  `--dry-run`, then run lint and browser/navigation checks.
  - The split keeps registration order even if `<slides>` differs; reconcile
    the two deliberately.
  - Review the reported slide IDs, especially heading and positional fallbacks.
    Positional canonical IDs exclude generated band headers and require the
    remaining slide count to match the authored array.
  - `--check` reports whether a split is needed, not whether behavior is
    unchanged.
  - It refuses unsafe IDs, conflicting output files and missing script anchors
    rather than writing a partial migration.
- `scope: true` marks the slide element with `data-slide-scope="<id>"` and
  rewrites `css` selectors under `[data-slide-scope="<id>"]` (root/ancestor
  theme selectors such as `body.light` or `.still` stay outside) and prefixes
  `@keyframes` names plus matching `animation` / `animation-name` declarations.
  It applies only to the module's `css`, not to styles inserted by a builder or
  kept in shared deck CSS.
- A slide's URL hash is not a DOM id. For browser checks, target `.slide.active`
  or a specific accessible role, such as a link, rather than matching text that
  may also appear in the live status region.
- `uid(suffix)` returns `"cr-<safeId>-<suffix>"` and `url(suffix)` returns
  `"url(#cr-<safeId>-<suffix>)"` (`safeId` replaces characters outside
  `[a-zA-Z0-9_-]` with `-`); use them for SVG `<marker>`, `<clipPath>`,
  `<linearGradient>`, `<mask>` and `<filter>` ids.
- `deck.js` keeps the shared CSS and calls `create({ kit, ... })` without
  `slides`. `kit({ h, ... })` returns shared helpers and data, merged into the
  services each `build` receives (`brand` above). `build` returns one slide with
  an `el`; its `id` defaults to the module's.
- Registration (`<script>` tag) order determines band and column order.
  [Generated previews](mechanics-spatial.md#upgrade-an-existing-deck) can defer
  `build` until first use. Don't rely on builder side effects in another slide.
  Passing `create({ slides })` while modules are registered throws.
- Registering an `id` twice, or returning a different `id` from `build`, throws.

## Shared diagram and control kit

Use `svgLabel` and `rangeInput` from `build`, `kit` or `CracktroDeck`. Set
repeated label styles once in `deck.js` rather than defining a text builder per slide:

```js
kit: ({ svgLabel }) => ({
  tick: svgLabel({ "text-anchor": "middle", "font-size": 28, fill: "var(--ink)" }),
}),
```

In a slide, `tick(x, y, 0)` returns literal SVG text. Override attributes for
one mark with `tick(x, y, "Peak", { fill: "var(--accent)" })`.
`rangeInput("Penalty", { min: 0, max: 6, value: 0 }, paint)` returns a native
slider. Show the same label beside it. Arrow, Home, End and Page keys adjust
the slider without stepping the deck. `paint` receives a number on input;
call it yourself for initial rendering and programmatic resets. `step` defaults to 1.

Add `cr-motion` to each animated mark whose base style is its final state.
It disables CSS animations, transitions and `--cr-tween` for still frames,
reduced motion and viewer motion-off. It does not hide the mark or change siblings.

## Split a templated slide

Call `splitSlide(content, visual)` from `CracktroDeck` or build services to
keep the template left and place a diagram, SVG or interactive visual right.
Opt in by slide ID; leave other templates unchanged.

```js
CracktroDeck.slide({
  id: step.id,
  build: services => {
    const { h, splitSlide } = services;
    const base = buildCourseSlide(step, services); // existing template and notes
    const figure = courseFigures.get(step.id); // deck-authored map of approved assets
    if (!figure) return base;
    return {
      ...base,
      el: splitSlide(base.el, h("img", { src: figure.src, alt: figure.alt })),
    };
  },
});
```

The helper moves both elements into a new `.slide` root. Style the template
by its retained classes; it loses `.slide`. Size panes with `.cr-split-content`
and `.cr-split-visual` (default 60/40). Check long titles and dense templates
at reduced width. Build interactive visuals in reviewed deck source, attach
hooks to the returned slide and supply a reading equivalent where needed.
Splitting alone adds no slide or step.

Open `#feature-split-slide` in the full starter deck's Features band to step
through a workflow run beside its lesson. The
[workshop example deck](engine/split-slide.browser.fixture.html) exercises
an SVG image, a static flow, and a stepped visualization using a shared course
template. Existing figures for these topics were found in the workshop's
Markdown; the example uses original visuals rather than redistributing these
source files:

| Tutorial step | Existing SVGs in `githubnext/gh-aw-workshop` |
|---|---|
| [GitHub Actions basics](https://github.com/githubnext/gh-aw-workshop/blob/307c186c64ac488e4328856ecec407938a921a49/workshop/04-github-actions-intro.md) | [Workflow anatomy](https://github.com/githubnext/gh-aw-workshop/blob/307c186c64ac488e4328856ecec407938a921a49/workshop/images/04-actions-anatomy-dark.svg) |
| [Agentic workflow concepts](https://github.com/githubnext/gh-aw-workshop/blob/307c186c64ac488e4328856ecec407938a921a49/workshop/05-agentic-workflows-intro.md) | [Three key terms](https://github.com/githubnext/gh-aw-workshop/blob/307c186c64ac488e4328856ecec407938a921a49/workshop/images/05-three-terms-dark.svg), [workflow lifecycle](https://github.com/githubnext/gh-aw-workshop/blob/307c186c64ac488e4328856ecec407938a921a49/workshop/images/05-workflow-lifecycle-dark.svg), [classic vs. agentic](https://github.com/githubnext/gh-aw-workshop/blob/307c186c64ac488e4328856ecec407938a921a49/workshop/images/00-actions-vs-agentic-dark.svg) |
| [Running a workflow](https://github.com/githubnext/gh-aw-workshop/blob/307c186c64ac488e4328856ecec407938a921a49/workshop/08-run-your-workflow.md) | [Run lifecycle](https://github.com/githubnext/gh-aw-workshop/blob/307c186c64ac488e4328856ecec407938a921a49/workshop/images/08-run-lifecycle-dark.svg) |

These figures also have `-light.svg` variants listed in their source Markdown.
When using a figure in the same consuming repository, resolve its path relative
to the source step, not the deck page.

## Definition slides

Just expanding an acronym? Use an [inline definition](acronym-definitions.md).

A definition slide defines one term as a dictionary entry: headword, pronunciation, part of speech, numbered
senses with optional labels and usage examples, origin and see-also. `definition(cfg)` (on `CracktroDeck` and in
`build` services) returns the complete slide:

```js
// deck/cracktro.js
window.CracktroDeck.slide({
  id: "cracktro",
  build: ({ definition }) => definition({
    group: "intro",
    term: "cracktro",
    pronunciation: "/ˈkræk.trəʊ/",
    partOfSpeech: "noun",
    senses: [
      { label: "computing", text: "A short animated intro that cracking groups added to software.", example: "The disk opened with a scrolling cracktro." },
      "A talk deck that runs as code.",
    ],
    origin: "Blend of crack and intro, 1980s demoscene.",
    seeAlso: ["demo", "intro"],
    reveal: true, // optional: each later sense is one presenter step
  }),
});
```

- Declare it in its slides.md section with `#### Visualization` → `slide-type: definition` (no other keys
  needed). That declaration exempts the slide from [Story Rank](story-rank.md#shared-rules): it is never
  judged, flagged, scored, stored or counted for liveness, and `story/check.mjs` requires no `#### Rank` for it
  (it rejects one). `rank.mjs signals` fails when a `definition(cfg)` slide lacks the declaration.
- The `.cr-def*` styles have zero specificity; deck CSS restyles them. `kicker` defaults to `Definition` (`""`
  hides it). It still needs Summary, Keywords and Captions like any slide.
- Use it to pin a term the talk depends on, not as a substitute for a slide that proves a point.

## Content loaders

`CracktroDeck.load(config)` replaces `create` in `deck.js` and builds a deck
from content the engine never interprets:

```js
// deck.js
CracktroDeck.load({
  content: "./talk.md", // a URL, a list of URLs, or an async function
  as: "text", // or "json", "arrayBuffer", "blob" for fetched URLs
  parse: (text, { modules }) => ({ order: myOrder(text, modules) }),
  kit, css, bands, // the rest is ordinary create() config
}).catch(err => console.error(err));
```

- `parse(content, { modules })` may be async. `content` is the fetched body (a
  list for a list of URLs); `modules` holds registered module ids in
  registration order.
- `parse` returns slides (an array, or a factory of the services), a config
  fragment merged over the rest of `config`, or nothing.
- A fragment's `order` lists registered module ids to build, in order. Unknown
  or repeated ids throw; omitted modules are dropped with a console warning.
  Slides `parse` builds itself throw while modules are registered.
- `load` returns a promise of the controller; `CracktroDeck.deck()` stays
  `null` until then (verify tools wait for it).
- A failed fetch, non-2xx response, failed parse or failed `create` rejects the
  promise and dispatches window event `cracktro:error` (`event.detail.error`).
- `fetch` fails from `file://`: serve over HTTP. Published builds must ship the
  content files.
- Content is data only. A parser never turns content into scripts or script
  URLs; slide code comes only from reviewed `deck/<id>.js` files.

## Bands, order and stable ids

The runtime builds rows from each slide's `group`:

1. A group's **first appearance in the slide source** sets row order; key order
   in `BANDS` or `THEME` does not.
2. `create({ last: "finale" })` moves that group to the end. `finale` is not
   otherwise reserved.
3. Within a group, main-line slides keep source order. A slide with
   `under: "pattern"` moves right after its same-group `key: "pattern"` head;
   siblings keep source order. An orphan `under` throws. Columns work in any
   band.
4. A `BANDS` entry inserts a generated header before that group's slides. A
   group absent from `BANDS` has no header, even `intro` or `finale`. `SOLO`
   only supplies row labels; it neither orders rows nor suppresses a `BANDS`
   entry.

```js
const BANDS = {
  // group -> [visible header title, subtitle, optional pinned HEADER id]
  build: ["Build with the skill", "From a prompt to a published talk", "build-with-the-skill"],
};
```

The key `build` is the slide `group` and theme key. The third element (or `id`
in the object form) is the generated **header slide id**, `#build-with-the-skill`,
not a second group; without it the heading slug is used. Starter mappings
(names only; row order comes from first appearances in the starter source):

| Group | Visible header | Pinned header id |
|---|---|---|
| `features` | Features | `features` |
| `build` | Build with the skill | `build-with-the-skill` |
| `move` | Navigate | `navigate` |
| `show` | Present | `present` |

The minimal starter uses a `story` group pinned to `your-story`; its
`intro`/`finale` groups have no `BANDS` entry.

- Each slide gets an explicit `id` or a heading slug; duplicate slugs gain
  `-2`, `-3`, … Pin important ids before changing headings.
- Generated headers count in numbering and `<slides>` metadata, so positions
  shift on insertion: link by stable `#id`, never by position.
- Keep `<slides>` in runtime order, including headers and column examples.

### Band header template

Give a `BANDS` entry as an object to have the runtime render the header:

```js
const BANDS = {
  guard: {
    title: "The boundary",                 // required: large display title
    subtitle: "Assume the agent is compromised, then prove the walls hold",
    id: "the-boundary",                    // optional pinned header id
    kicker: "Threat model",                // optional short theme label after "Part NN / NN"
    question: "What can a compromised agent still reach?", // optional dramatic question
    icon: "lock",                          // optional AW icon name (copilot, pr, issue, lock, shieldCheck, ...) or 24x24 SVG path strings
    chapters: [["guard-intent", "Read the policy"], ["guard-proof", "See it hold"]], // optional progressive agenda
  },
};
```

- Tuples and objects may be mixed. Unknown keys, an empty `title`, non-string
  text fields or an unknown icon name throw at `create`.
- The header uses the band theme's colours. The runtime fits the title, subtitle
  and question above the tiles even with motion off. The title can shrink to 45% of
  its original size; keep it short. Its accessible name is the full title,
  even when the letters animate separately.
- Speaker notes say "Why:" followed by the subtitle and question.
- Tiles show main-line slide headings (not kickers). A column head shows its
  example count; examples get no tiles. The miniature band map uses the
  `kicker` when supplied.
- `chapters` (2 or more `[firstSlideId, label]` pairs): start at the band's
  first main-line slide, list later starts in deck order; each chapter holds the
  tiles up to the next start. The header opens with chapter 1 and Right reveals
  one more chapter per press. Long chapter lists scroll to stay below the title;
  focus a chapter to scroll it with the keyboard. Without `chapters` the header
  has no steps.
- `prototypes: { group: "Product name" }` marks every slide in that band,
  including its header, as a research prototype.

Default talk: one theme and dramatic question per [headed band](adventure.md)
(`story-craft.md` §6). Title, inspiration, standalone finale → header-less
`solo: true` in **story inventory**, distinct from runtime `solo` map.
Unplanned band-size outlier → review arc, don't resize automatically.

### Worked examples from gh-aw, not host requirements

The reference deck pins the `cost` header to `cost-optimization` (copying the
group name alone would lose that link) and uses `key`/`under` columns such as
`prr`, `improvers`, `docs`, `continuous-ai` and `intent`. These illustrate the
mechanism; they are not mandatory bands, workflows or paths.
