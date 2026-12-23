# Cracktro mechanics: slides, bands and ids

Part of [Cracktro deck mechanics](mechanics.md).

## Slide files

Each slide file registers one slide module before `deck.js` runs:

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
  not `null` or a class string in the second slot.
- `index.html` loads `runtime.js`, then one `<script defer src="./deck/<id>.js">`
  per slide in slide-list order, then `deck.js`. A file the page does not load
  is not in the deck; the scaffold warns about unloaded files and tags naming
  missing files.
- After adding or reordering slides in `<slides>`, run
  `node <skill-dir>/scaffold.mjs --sync-scripts` to rewrite the tags in
  canonical order.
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
- Slides build in registration (`<script>` tag) order, which is the source
  order for bands and columns. Passing `create({ slides })` while modules are
  registered throws.
- Registering an `id` twice, or returning a different `id` from `build`, throws.

## Inline acronym definitions

For an acronym unfamiliar to the audience, highlight the first visible occurrence in deck
reading order (including reveal order within a slide). Use a native text button with a
persistent underline and a visible keyboard focus outline; don't rely on color or hover alone.
Click, tap, Enter or Space opens a labeled modal with the expansion and a short explanation
in context. Don't open it automatically or require it to proceed. Close or Escape dismisses it
and returns focus to the button, which remains available on revisit.

Build the trigger and dialog as DOM nodes in the introducing slide's `build` function:

```js
const labelId = uid("ci-definition");
const dialog = h("dialog", { "aria-labelledby": labelId, onclose: () => trigger.focus() },
  h("p", { id: labelId }, "CI: Continuous integration"),
  h("p", {}, "Automated checks run whenever code changes."),
  h("button", { type: "button", autofocus: true, onclick: () => dialog.close() }, "Close"),
);
const trigger = h("button", {
  class: "ci-term", type: "button", "aria-haspopup": "dialog",
  onclick: () => dialog.showModal(),
}, "CI");
el.append(h("p", {}, trigger, " catches integration problems early."), dialog);
```

Style `.ci-term` to fit the surrounding text and check the highlight and focus in both color
schemes. Spell out the acronym on first use in the reading equivalent so it doesn't depend on
the dialog. Leave every later on-slide occurrence as ordinary text, even on the introduction slide.
After edits or reordering, check that only the new first occurrence opens the definition.

## Definition slides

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
- The header uses the band theme's colours. The title (with long subtitles and
  questions) shrinks, to 45% at most, to fit above the tiles; keep titles short
  anyway.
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

For a produced default talk, plan [headed bands](adventure.md) around
one theme and dramatic question (`story-craft.md` §6). Title, inspiration and
standalone finale are header-less `solo: true` entries in the **story
inventory**; this editorial field is distinct from the runtime `solo` map. The
band-size advisory flags unusually short or long unplanned bands for arc review, not resizing.

### Worked examples from gh-aw, not host requirements

The reference deck pins the `cost` header to `cost-optimization` (copying the
group name alone would lose that link) and uses `key`/`under` columns such as
`prr`, `improvers`, `docs`, `continuous-ai` and `intent`. These illustrate the
mechanism; they are not mandatory bands, workflows or paths.
