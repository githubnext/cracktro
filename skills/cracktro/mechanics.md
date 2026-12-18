# Cracktro deck mechanics

Talk content lives in `<deck>/deck.js` and its slide files `<deck>/deck/<id>.js`;
the reusable engine is `<skill-dir>/engine/runtime.js`, copied into the deck by
the scaffold. `<skill-dir>`, `<deck>` and `<slides>` come from `SKILL.md` and
the host layout. The authoritative API is `engine/runtime.d.ts`.

## Slide files

Each slide file registers one slide module before `deck.js` runs:

```js
// deck/title.js
window.CracktroDeck.slide({
  id: "title",
  scope: true, // optional; scopes selectors & @keyframes under #slide-title
  css: `.ti-logo { width: 64px; }`, // optional; appended after create({ css })
  build: ({ h, uid, url, brand }) => {
    const gradId = uid("glow"); // "slide-title-glow" (collision-free SVG <defs> id)
    return { group: "intro", el: h("div", "ti-logo", brand), /* fill: url("glow") */ };
  },
});
```

- `index.html` loads `runtime.js`, then one `<script defer src="./deck/<id>.js">`
  per file in slide-list order, then `deck.js`. A file the page does not load
  is not in the deck; the scaffold prints a warning for unloaded files and for
  tags naming missing files on every run. Run
  `node <skill-dir>/scaffold.mjs --sync-scripts` after reordering or adding
  slides in `<slides>` to rewrite the `./deck/<id>.js` tags in canonical order.
  `scaffold.mjs` (including `--minimal` and `--scheme light`) scaffolds new
  decks in per-slide `deck/<id>.js` layout by default, `build/cli.mjs --lint`
  enforces one slide per file (`deck/one-file-per-slide`), and
  `node <skill-dir>/split-deck.mjs` (or `build/cli.mjs --split`) breaks an
  existing monolithic `deck.js` or multi-slide `deck/*.js` into `deck/<id>.js`.
  Preview with `--dry-run`, review the diff, and run the deck's lint and
  browser/navigation checks afterward. The split preserves registration order,
  even if `<slides>` has a different order; reconcile the two deliberately.
  `--check` checks whether a split is needed, not whether the generated deck
  behaves the same. The splitter refuses unsafe IDs, conflicting output files,
  and missing script anchors rather than writing a partial migration.
- `scope: true` rewrites each selector in `css` under `#slide-<id>` (keeping
  root/ancestor theme selectors such as `body.light` or `.still` outside
  `#slide-<id>`) and prefixes `@keyframes` names plus matching `animation` /
  `animation-name` declarations so co-mounted slides cannot collide. It only
  applies to the module's `css` property: styles inserted by a slide builder
  or retained in shared deck CSS are not scoped by the splitter.
- Slide builders receive `uid(suffix)` (`"slide-<id>-<suffix>"`) and
  `url(suffix)` (`"url(#slide-<id>-<suffix>)"`) for collision-free SVG
  `<marker>`, `<clipPath>`, `<linearGradient>`, `<mask>` and `<filter>` ids.
- `deck.js` keeps the shared CSS and calls `create({ kit, ... })` without
  `slides`: `kit({ h, ... })` returns the deck's shared helpers and data,
  merged into the services each `build` receives (`brand` above). `build`
  returns one slide with an `el`; its `id` defaults to the module's.
- Slides build in registration order, so source order (bands, columns)
  follows the `<script>` tag order. Passing `create({ slides })` while modules
  are registered throws: a deck uses one or the other. Registration stays eager
  today; one file per slide lets a later runtime load slides lazily.
- `id` must be unique; registering an id twice, or returning a different `id`
  from `build`, throws.

## Content loaders

`CracktroDeck.load(config)` builds a deck from content the engine never
interprets. `deck.js` calls it in place of `create`. It passes a content
source and a `parse` callback that owns the format, plus any `create` config:

```js
// deck.js
CracktroDeck.load({
  content: "./talk.md", // a URL, a list of URLs, or an async function
  as: "text", // or "json", "arrayBuffer", "blob" for fetched URLs
  parse: (text, { modules }) => ({ order: myOrder(text, modules) }),
  kit, css, bands, // the rest is ordinary create() config
}).catch(err => console.error(err));
```

- `parse(content, { modules })` may be async. `content` is the fetched body
  (a list when `content` is a list of URLs). `modules` holds the registered
  slide module ids in registration order.
- `parse` returns one of three things. The first is slides: an array, or a
  factory of the services. The second is a config fragment, merged over the
  rest of `config`. The third is nothing.
- A fragment's `order` lists the registered module ids to build, in that order.
  Unknown or repeated ids throw. Modules it leaves out are dropped with a
  console warning. Slides that `parse` builds itself follow the usual rule:
  they throw while modules are registered.
- `load` returns a promise of the controller. `CracktroDeck.deck()` stays `null`
  until then, so the verify tools, which wait for it, keep working.
- A failed fetch, a non-2xx response, a failed parse or a failed `create`
  rejects the promise. It also dispatches the window event `cracktro:error`
  (`event.detail.error`).
- `fetch` does not work from `file://`, so serve the deck over HTTP. The error
  says so. Published builds must also ship the content files.
- Content is data only. Slide code still comes from reviewed `deck/<id>.js`
  files loaded by `index.html`. A parser never turns content into scripts or
  script URLs.

## HTML card connectors (opt-in)

Slide builders and `kit(services)` receive
`connect(container, pairs, { shape = "straight", step = pairs.length })`.
`pairs` is an array of `[fromElement, toElement]` HTML descendants of the
container. `aw.wire()` builds an SVG path element.

```js
build: ({ h, connect }) => {
  const a = h("div", { class: "card" }, "Source");
  const b = h("div", { class: "card" }, "Target");
  const cards = h("div", {
    style: { display: "flex", gap: "100px" },
  }, a, b);
  const links = connect(cards, [[a, b]], { step: 0 });
  let done = 0;
  return {
    group: "story",
    el: h("section", { class: "slide" }, cards),
    enter(dir) { done = dir < 0 ? 1 : 0; links.start(); links.step(done); },
    onNext() { if (done) return false; links.step(++done); return true; },
    onPrev() { if (!done) return false; links.step(--done); return true; },
    steps: () => [done, 1],
    still() { done = 1; links.step(done); links.stop(); },
  };
}
```

The decorative, pointer-transparent `links.el` SVG overlays the container
without participating in flex/grid layout. Each line connects the facing
edge centres on the dominant horizontal or vertical axis; `shape: "curve"`
uses a cubic Bezier instead. Measurement accounts for the deck's axis-aligned
stage scaling, nested offset parents, borders and padding. A static container
is temporarily positioned relative; its original inline position is restored
when its last connector handle is destroyed.

`links.step(n)` shows the first `n` pairs (a nonnegative integer), retaining
that state through all redraws, including hidden slides becoming visible.
Container/endpoint resize, window resize and descendant scroll schedule a
coalesced redraw. Call `links.redraw()` after position-only changes (for
example reordering same-sized grid cells or translating a card), or from
`tick` while those positions animate. Rotated/skewed containers or cards are
not supported. Hidden/zero-size endpoints have no path.
Endpoints are fixed at creation; destroy and recreate to change the pairs.

Lines inherit `currentColor` and have an animated dash by default; style
`.cr-connect` / `.cr-connect-line` for deck-specific stroke or dash treatment.
Both system reduced motion and the viewer's Q setting stop dash animation
without changing visibility. The overlay supplies no semantic relationships:
keep labels and an accessible reading equivalent in the slide content.

Creation starts observation, including when built before attachment.
`stop()` disconnects observers/listeners and stops animation but retains the
overlay and step; `start()` resumes and redraws. `destroy()` also removes the
overlay and is idempotent; a destroyed handle cannot restart. The helper does
not add slide hooks or change navigation: the owner calls these methods when
pausing or disposing a diagram (there is no automatic slide-leave hook).

## Bands, order and stable ids

The runtime builds rows from each slide's `group`:

1. A group's **first appearance in the slide source** determines row order.
   The order of keys in `BANDS` or `THEME` does not reorder rows.
2. `create({ last: "finale" })` moves that group to the end, wherever its
   source appeared. `finale` is not otherwise a reserved last group.
3. Within a group, main-line slides keep source order. A slide with
   `under: "pattern"` moves immediately after its same-group
   `key: "pattern"` head, with sibling examples in source order. An orphan
   `under` throws. Columns work in any band.
4. A `BANDS` entry inserts a generated header before that group's slides.
   A group absent from `BANDS` has no header, even if named `intro` or
   `finale`. `SOLO` supplies row labels; it neither orders rows nor suppresses
   an entry in `BANDS`.

```js
const BANDS = {
  // group -> [visible header title, subtitle, optional pinned HEADER id]
  build: ["Build with the skill", "From a prompt to a published talk", "build-with-the-skill"],
};
```

The object key `build` is the slide `group` and theme key; the third tuple
element (or `id` in the object form below) is the generated **header slide id**, hence `#build-with-the-skill`,
not a second group. Without the third element, normal heading-slug id
generation applies. Starter mappings are:

| Group | Visible header | Pinned header id |
|---|---|---|
| `features` | Features | `features` |
| `build` | Build with the skill | `build-with-the-skill` |
| `move` | Navigate | `navigate` |
| `show` | Present | `present` |

### Band header template

Instead of hand-designing a band's title slide, give its `BANDS` entry as an
object and the runtime renders the header from that context:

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

Tuples and objects may be mixed. Unknown keys, an empty `title`, non-string
text fields or an unknown icon name throw when the deck is created. The
header uses the band theme's colours; the title shrinks (to 45% at most) until
it fits its column above the tiles, and long subtitles and questions shrink
with it, so supplied text never overlaps the tiles. Speaker notes say "Why:"
followed by the subtitle and question. Keep titles short anyway: the fit is a
safety net, not a reason to write sentences.

This table maps names, not runtime ordering: inspect the starter's slide
source for first appearances. The minimal starter uses a `story` group and
pins its header to `your-story`. Its `intro`/`finale` groups have no `BANDS`
entry.

Each slide gets an explicit `id` or a heading slug; duplicate slugs gain
`-2`, `-3`, etc. Pin important ids before changing headings. Generated headers
participate in numbering and `<slides>` metadata, so positions shift after
insertions; always link by stable `#id`. Keep `<slides>` in runtime order,
including headers and column examples.

Headers label tiles with their main-line slide headings, not their kickers.
A column head shows its example count, but examples do not get their own
tiles. The miniature band map uses the band's kicker when supplied, so it
can stay compact beside an action title. To break up a busy agenda, add 2 or
more `chapters` as `[firstSlideId, label]` pairs. Start at the band's first
main-line slide and list the later chapter starts in deck order. Each chapter
contains the tiles up to the next start. The header opens with the first
chapter's tiles and Right reveals one additional chapter at a time; all
tiles remain available once revealed. Without `chapters`, the header has no
in-slide steps. `prototypes: { group: "Product name" }` marks every slide in
that band, including its header, as a research prototype.

For a produced default talk, plan headed bands as 3–7 main-line slides around
one theme and dramatic question (`story-craft.md` §6); title, inspiration and
standalone finale are header-less `solo: true` entries in the **story
inventory**. That editorial `solo` field is not a slide-runtime option or the
runtime's `SOLO` label map. The tutorial/minimal starter illustrates APIs,
not a finished default talk's editorial band-size requirement.

### Worked examples from gh-aw, not host requirements

The reference deck pins the `cost` header to `cost-optimization`; copying the
group name alone would not preserve that link. In `process`, `prr` heads
review examples, `improvers` heads improvement loops and `docs` heads docs
auditors. In `platform`, Continuous AI hangs under `key: "continuous-ai"`;
guide slides hang under `key: "intent"`. These show the same-group
`key`/`under` mechanism, not mandatory bands, workflows or documentation paths.

## Navigation and steps

- Cmd+Left/Right on macOS, Alt+Left/Right on Windows/Linux, horizontal swipes
  and dock previous/next change slides without running steps. Left/Right
  follows the main line, skipping column examples.
- Right/Space/Enter and Left/Backspace first call `onNext`/`onPrev`; returning
  `true` consumes the key, otherwise navigation proceeds.
- Up/Down walks a column's head and examples; outside a column or past its
  ends it changes bands. PageUp/PageDown and Shift+Up/Down change bands.
  Down lands at the next band's start; Up preserves the intended main-line
  position, clamped to the shorter band. U returns from an example to its head.
- Shift+Home goes to the first slide of the band. Digits then Enter jump by
  position; search and stable hashes are safer for durable references.
- G opens the map. Header tiles and map tiles jump explicitly; ordinary
  canvas clicks do not advance. On touch, tap the slide to reveal the next
  step without leaving the slide. Horizontal swipes skip steps and
  a two-finger pinch in opens the map; browser-zoomed pages retain native
  pinch behavior. Notes, dialogs and form fields keep their native gestures.

Every slide with `onNext` must supply `steps(): [done, total]`. `total` is the
number of **consumable presses**, not the count of nodes, cards, edges or
events. Keep `done < total` exactly while `onNext()` would return `true`;
the next press after completion navigates. The toolbar pips (or `done/total`
above 12) and presenter readout use this hook. A stepped slide whose own
content keeps ←/→ once focused (a graph viewer pans with them) sets
`stepNav: true`: the dock then shows previous and next step buttons beside the
slide arrows. They run the same steps as ←/→ and are disabled at either end.
When spreading or wrapping a stepped slide, preserve its `steps` hook alongside
`onNext`/`onPrev`; overriding navigation also requires updating the reported count.
Helpers with differently named methods need explicit wiring, as below.

When the author wants the whole sequence to play automatically, use the
slide lifecycle and clock below without `onNext`, `onPrev`, or `steps`.
Set `#### Steps` to `none` in `slides.md` to make zero presenter steps
explicit. Arrow keys then navigate instead of waiting for a reveal.

Each consumed step is announced to screen readers once it settles. Give a
slide `describe(step, total, direction)` returning a sentence, or a `slides.md`
`#### Steps` list, when a step's change is not conveyed by its newly visible
text (`a11y.md` "Time-aware step descriptions"). Every step and animation
sub-step is addressable as `<id>@<step>[.<sub>|+<ms>]` for structured
diagnostics (`diagnose.md`).

### Opt-in per-step emphasis

`CracktroDeck.reveal(el, n = 0)` is also available as `reveal` in the slide
builder/shared kit services. It captures descendants marked `data-step="k"`
(nonnegative integers; `0..n` when `n > 0`). `n` is the number of consumable
presses, not the number of elements; multiple items may share a step.

```js
build: ({ h, reveal }) => {
  const el = h("section", { class: "slide" },
    h("h2", {}, "A readable build"),
    h("div", { "data-step": 1 }, "First idea"),
    h("div", { "data-step": 2 }, "Second idea"));
  return { group: "story", el, ...reveal(el, 2) };
}
```

Spread the helper before any custom hooks, and delegate to its corresponding
method when overriding one. It returns `enter(dir)`, `onNext()`, `onPrev()`,
`steps(): [done, n]`, `still()`, and `reset(dir = 1)`. Initial/forward entry and reset start
at 0; negative entry/reset starts at `n`; `still()` jumps synchronously to `n`
for PDF/static export. Next/previous return false at the
bounds, leaving normal slide navigation intact. It installs no listeners and
does not infer steps from the active slide or change existing `steps()` helpers.

Each item receives `cr-reveal-item` and exactly one state class:
`cr-reveal-future` (dimmed), `cr-reveal-current` (outlined/lifted), or
`cr-reveal-previous` (full opacity, no lift). Earlier items stay readable.

`reveal` also drives step-synced patterns without wrapping every hook:

- It mirrors the step on the container as `el.dataset.step`, so slide CSS can
  key on `.my-slide[data-step="3"]`.
- Descendants marked `data-lit="1 3"` (space-separated steps, `0..n`) get
  `cr-reveal-lit` exactly at those steps: highlight a code line or the stage
  part it powers. The runtime ships no style for it; the slide's CSS does.
- `figure: { el: figure, labels }` sets the element's `aria-label` before
  `onStep` on every paint. Supply one nonblank string per state, including
  the opening frame (`labels[0]`) and the finished frame (`labels[n]`).
  This does not announce steps: use `describe` separately for announcements
  (a callback or an array starting with the first press, `describe[0]`).
- `onStep(step, total, meta)` runs after every change (construction,
  `enter`/`reset`, next, prev, `still`). Use it for other step-driven state
  and spread the helper as-is instead of re-wrapping the navigation hooks.

For bespoke state machines that do not use `data-step` DOM classes, use
`CracktroDeck.stepper(total, { onStep, describe, el })` (also passed to
`build` and `kit` as `stepper`):

```js
build: ({ h, stepper }) => {
  const readout = h("output");
  const step = stepper(3, {
    onStep(i, total) { readout.textContent = `${i}/${total}`; },
    describe: ["Queued", "Verified", "Shipped"],
  });
  return { group: "story", el: h("section", { class: "slide" }, readout), ...step };
}
```

`stepper` implements `enter(dir)` (`0` forward, `total` backward), `onNext()`,
`onPrev()`, `steps(): [i, total]`, `still()` (jumps to `total`), `reset(dir)`
and `current()`, eliminating drifted `onPrev`/`enter(-1)`/`still()` boilerplate.

**Timed steps.** For overlapping animation cues, load `<script defer src="./scenes.js"></script>`
after `runtime.js` and before slide scripts. Re-run the scaffold to copy the
module (detected from the script or `CracktroScenes`, or use `--with scenes`).
Keep using `reveal` for ordinary reveals.

```js
build: ({ h }) => {
  const bar = h("progress", { max: 1 });
  const result = h("output", {}, "Verified");
  const el = h("section", { class: "slide" }, bar, result);
  const scene = CracktroScenes.create([
    {}, // opening frame, before the first press
    { fill: { duration: 800 }, fade: { delay: 600, duration: 400 } },
  ], {
    el, describe: ["Verify the build"], finishOnNext: true,
    render(step, progress) {
      bar.value = step ? progress.fill : 0;
      result.style.opacity = step ? progress.fade : 0;
    },
  });
  return { group: "story", el, ...scene };
}
```

Each entry names cues local to that step. `delay` (default 0) and `duration`
are milliseconds; duration 0 switches at the delay. Draw the whole frame from
the step and each cue's linear 0–1 progress, without relying on earlier renders.
The deck drives `tick` and `remaining()` tracks the last cue to finish. Next
normally advances immediately; `finishOnNext: true` spends a press finishing
an active step first. Prev, backward entry and reduced motion show completed
steps; `still()` draws the completed final step. Forward entry starts over.

```js
const el = h("section", { class: "slide fig" },
  h("pre", {}, h("span", { "data-lit": "1" }, "id: …"), h("span", { "data-lit": "2 3" }, "group: …")),
  figure);
const aria = ["Empty board", "Id set", "Group set", "Both set"];
return { group: "story", el, ...reveal(el, 3, { figure: { el: figure, labels: aria } }) };
```
Omitting `n`, or passing 0, makes **all items current and visible**, regardless
of their marker numbers, and consumes no presses. Unmarked content is untouched.
The helper changes only these classes, not focusability or ARIA visibility;
future content is dimmed, not hidden. Markup must exist before construction;
invalid counts/markers throw. Deck CSS can override the prefixed styles.
Reduced motion (OS or Q) removes transitions and lift without changing states.
The default tutorial starter uses `reveal` for its shared step helper, which
also mirrors the current step onto the slide section for bespoke visuals.
Existing generated decks are not migrated and retain their original styling.

Helper contracts differ:

- `aw.history` has one stop per event **plus a final end stop**, so N events
  currently means N+1 stops. Use `history.steps()` directly rather than
  guessing from `events.length`; while autoplay runs, stopping it still
  consumes a press. `reset(1)` starts before the first event; `reset(-1)`
  starts at the end. `next`, `prev`, `key`, `tick` and `steps` wire to the
  corresponding slide hooks. A toggles autoplay and `.` jumps to the end.
- `aw.process` and `aw.cues` animate a timeline/cue sheet; neither creates a
  manual `onNext` contract or a universal press count. A stepped wrapper must
  implement and report its own actual consumed steps.
- `aw.tiles`, `aw.race` and `aw.crew` expose visual animation, not automatic
  slide-step counts. `aw.activity.show(date)` paints a count grid up to a date;
  it does not consume navigation presses. Synchronize it through the owning
  slide or `history`'s `onProgress`.

```js
const history = aw.history({ events });
slides.push({
  id: "project-history",
  group: "context",
  el: h("section", { class: "slide demo-history" }, history.el),
  enter: dir => history.reset(dir),
  tick: t => history.tick(t),
  onNext: () => history.next(),
  onPrev: () => history.prev(),
  onKey: e => history.key(e),
  steps: () => history.steps(),
});
```

`CracktroDeck.deck().step(direction = 1)` follows the same step-then-navigation
path and returns `true` only when a hook consumed the step.
`next()`/`prev()` intentionally skip in-slide steps.
`go(index, { restart: true })` explicitly replays forward `enter(1)`, even on
the current slide or when moving backwards. Ordinary `go(index)` retains
direction-dependent entry behavior.

## Transitions and slide lifecycle

Same-band main-line moves use horizontal pushes; crossing bands and moving
within a column use vertical up/down pushes. Direction follows destination
position. Ordinary entry/exit is **800 ms** with
`cubic-bezier(.26,.86,.44,.985)`; the old `.leaving` state is cleared after
800 ms.

Not every move finishes in 800 ms:

| Move | Normal-motion staging |
|---|---|
| Ordinary push | 800 ms |
| Forward entry into `red` from a non-red slide | 900 ms pre-cover, then 800 ms entry |
| Light/dark change, unless red-entry staging takes priority | 600 ms fade, 900 ms background swap, then 800 ms entry |

Concept helpers also have their own content choreography. Do not infer the
final visual frame from a 200 ms transform sample or a fixed 1 s sleep.
Reduced-motion behavior can bypass staging.

`enter(dir)` resets a slide, `tick(t)` runs only for the current unparked
slide, and `still()` optionally paints its finished export frame. Entry is not
always paired with exit: a linked peer reconnect or lobby replay can call
`enter` again directly. Keep it idempotent; `leave` runs on slide changes and
same-slide restarts. Use
`CracktroDeck.now()` or `tick`'s `t`, never wall time, for timed state: tour
jumps park the slide without re-entering it and stop its clock until return.
Evidence dialogs also hold its clock and animations.
`t` is an absolute monotonic timestamp in **milliseconds**, not time since entry
or a frame delta. Capture `start = CracktroDeck.now()` in `enter` and use
`t - start` for elapsed time; keep all timestamps on this same clock.

### Slide shaders

Use `loadShaderLayer` for optional WebGL visuals, not for simulation, controls,
or accessible content. In a slide file under `deck/`, import the engine with
`await import("../shaders.js")` on entry. The scaffold copies the module when
it sees the reference (or with `--with shaders`). Keep GLSL ES 1.00 fragment
source in a reviewed file in the deck, such as `shaders/backdrop.frag`, and
call `await loadShaderLayer(host, "./shaders/backdrop.frag", { signal })`.
The fragment URL resolves against the deck page and must be same-origin
HTTP(S), without redirects. Never derive it from participant input.

The host must be positioned and sized independently of the canvas. Keep an
HTML/SVG fallback in place: the canvas is pointer-transparent and hidden from
assistive technology. The loader returns `null` without WebGL and rejects on
load or compile failure. Report unexpected errors and keep the fallback.
Use a fresh `AbortController` per entry; abort any previous load and call
`layer?.dispose()` on exit and before a restart. If exit occurs during the
module import, skip setup once the entry's signal is aborted.

Call `layer.draw(seconds, uniforms)` from the slide clock or when its data
changes. The runner sets `u_time` (seconds) and `u_resolution` (buffer pixels,
long edge capped at 1024); custom uniforms are floats or vectors of two to
four floats. Use theme colors and draw a deterministic frame when
`CracktroDeck.reducedMotion()` is true and in `still()`. If setup is pending,
return its promise from `still()` so capture waits for the final draw. Hide
the decorative canvas in forced colors.

The starter's [factory burst slide](starter/deck/feature-shaders.js)
(`#feature-shaders`) is a worked example: SVG tiles and lane labels carry
every state, and `assets/shaders/factory-burst.frag` adds motion beneath them.
Its [F* model](starter/deck/FeatureShaders.fst) proves that each tile is drawn
from its own state, that the GLSL decodes the lane uniforms exactly as the
slide packs them, and the queue figures the slide shows. Run
`FSTAR_EXE=<path>/fstar.exe node --test starter/deck/feature-shaders.fstar.test.mjs`
after changing either file; without F* the proof is skipped and reported as
unverified, while the drift check still runs.

### Managed slide workers

For one-off computations, put one synchronous or async function in a reviewed
file beside the deck's runtime, e.g. `workers/total.js`:

```js
CracktroWorker.register(values => values.reduce((sum, value) => sum + value, 0));
```

In `build({ h, registerWorker })`, register the finished slide before returning
it. `CracktroDeck.registerWorker` is the same helper.

```js
const output = h("output", {});
const slide = {
  group: "dark", el: h("section", { class: "slide" }, output),
  enter() {
    total([2, 3, 5]).then(value => { output.textContent = String(value); })
      .catch(error => { if (error.name !== "AbortError") console.error(error); });
  },
};
const total = registerWorker(slide, "total");
return slide;
```

Use a literal file stem (letters, digits, `_`, `-`), never participant data,
a URL or a closure. Serve over HTTP(S). The first call while active starts a
dedicated worker. Arguments and results use structured clone; calls run FIFO,
including async work. A thrown error or uncloneable value rejects just that
call. Repeated `enter` reuses the worker. Leave, restart and page hide terminate
it and reject outstanding calls with `AbortError`; calls outside the slide's
active lifetime reject with `InvalidStateError`. Re-entry starts fresh.

For a WebGL simulation, keep the solver and both roads in worker-local state.
Use one handler for `init`, `advance` and `seek`. Return fresh snapshot buffers,
not the solver's live arrays: transfer detaches them in the worker.

```js
// workers/traffic.js, alongside the solver functions
CracktroWorker.register(command => {
  updateRoads(command);
  const roads = snapshots();
  return CracktroWorker.transfer({ t: time(), roads },
    roads.flatMap(r => [r.cars.buffer, r.ramps.buffer]));
});
```

Send `simulate({ type: "init", ...geometry })` on entry. In `tick`, accumulate
elapsed time while `simulate.pending()` is nonzero instead of queuing a frame
per tick. Otherwise send `simulate({ type: "advance", dt })` and draw the
resolved snapshot. For reduced motion or export, queue a `seek` after `init`
or the last advance. Return `simulate({ type: "seek", t }).then(draw)` from
`still()` so capture waits for the final draw. Handle `AbortError` on outstanding
calls when navigating away. For streaming state and simulation controls use
[CracktroSim](simulator.md).

### Lazy slide engines

Use `CracktroDeck.lazyEngine(id, options)` in `build` for an optional engine.
Use a literal `"graph"`, `"kinetic"`, `"repotown"` or `"uas"` so the scaffold
can include its dependencies. The runtime loads only fixed scripts beside
`runtime.js`, in dependency order, sharing requests across slides. No script URL
or source is accepted.

```js
const wait = h("p", { role: "status" }, "Loading scene…");
const el = h("section", { class: "slide" }, wait);
return {
  el, group: "examples",
  ...window.CracktroDeck.lazyEngine("kinetic", {
    el, wait, steps: 3, prewarm: "mount",
    error: message => `Scene unavailable: ${message}`,
    mount() {
      const scene = window.CracktroKinetic.scene(spec);
      scene.mount(el);
      return scene.slide();
    },
  }),
};
```

`steps` is the number of presses before the engine is ready. `mount(base)`
runs synchronously once per slide after loading; resolve assets against the
runtime directory `base`. Return hooks for `enter`, `leave`, `steps`, `onNext`,
`onPrev`, `describe`, `remaining` and `still` as needed. A departed visit
cannot enter after loading; release per-visit resources in `leave`. A failed
load or mount shows `error(message)` in `wait` on entry and retries next visit.

Omit `prewarm` for entry only (UAS). `"load"` fetches scripts from one slide
away (City); `"mount"` also mounts and calls `prefetch()` if present (Graph
and Kinetic). Keep expensive viewer or worker creation in `enter`.

### Same-origin interactive frames

Use `CracktroDeck.interactiveFrame(host, { src, title, label })` for trusted
same-origin content that needs its own document. Wire its `enter` and `leave`
methods to the slide. It creates no frame before entry, reuses one instance
across consecutive entries, and disposes that instance before removing it on
leave or restart. It loads the child URL only when the viewer explicitly
activates the frame. The child page can release timers and listeners from its
source file by defining `window.cracktroDispose`; the helper calls it once
while the frame is still connected. Remote URLs, `data:` URLs and inline child
scripts are not supported.

The frame stays inert and out of keyboard focus until its **Activate** button
is used, so child autofocus cannot steal focus during deck navigation. In the
child, listen for `cracktro:stage-visibility` and pause/resume its own clock
from `event.detail.visible`; the helper forwards the detail
`{ source: "cracktro", visible }` to the same-origin child window.
Shift+Esc returns focus to the activation button so deck arrow keys work again.
Reading view pauses the frame without destroying its state; leaving the slide
or restarting it creates a fresh instance.

```js
const frameHost = h("div", { class: "interactive-frame" });
const frame = CracktroDeck.interactiveFrame(frameHost, {
  src: "./interactive/counter.html",
  title: "Interactive counter",
});
slides.push({
  id: "counter",
  group: "demo",
  el: h("section", { class: "slide" }, frameHost),
  enter: frame.enter,
  leave: frame.leave,
  onNext: () => frame.send("next-step"),
  onPrev: () => frame.send("previous-step"),
});
```

`frame.send(command)` dispatches a synchronous, cancelable
`cracktro:frame-command` event on the loaded child window with detail
`{ source: "cracktro", command }`, where `command` is `"next-step"` or
`"previous-step"`. The source tag identifies the protocol; it does not
authenticate the sender. Call `preventDefault()` in the child only if it
consumed the command. At a step boundary, leave the event uncanceled so the
slide hook returns `false` and the deck navigates normally. For example, if
the child's `moveStep(direction)` returns whether it moved:

```js
window.addEventListener("cracktro:frame-command", event => {
  if (event.detail?.source !== "cracktro") return;
  const direction = event.detail.command === "next-step" ? 1 : -1;
  if (moveStep(direction)) event.preventDefault();
});
```

Commands aren't queued: before activation or load, in reading view, or after
leave, `send` returns `false` without delivery. Sending a command does not move
focus. The optional slide hooks above handle deck keys while focus is in the
deck; once focus moves into the frame, the child owns its own keys.

Slide animations loop at most **eight times** per visit by default, then hold
their finished frame. The runtime enforces this for CSS and Web Animations:
every infinite animation inside the current slide is capped at that many
iterations (its fill extended forwards so the last frame stays), and
re-entering the slide restarts the count. `aw.process` and `aw.race` stop after
the same number of cycles. Set the cap deck-wide with
`CracktroDeck.create({ animationLoops: 4 })`, or `animationLoops: Infinity` to
loop forever; any other value than a positive integer or `Infinity` throws.
A slide's own `tick` loop must do the same: clamp elapsed time with
`const e = Math.min(t - start, CracktroDeck.animationLoops() * cycle - 1)`, so
the final cycle's last frame stays on screen.

PDF export advances `onNext()` to the last step, calls `still()`, then holds
that frame without ticking. Looping and typewriter slides must provide a
synchronous, deterministic `still()` that populates the complete code, map
and cards; fast-forwarding their clock can land in an erase/retype phase.
Reuse an entry/reset helper only if it paints the fully populated frame.
`controller.capture(id, { width, height, image, quality })` prepares the same
final frame for tools (Story Rank) and returns `{ id, index, final, text,
image? }`: `final` is `"still"`, `"steps"` (steps and finite timers ran out)
or `"indeterminate"` (a `tick()` without `still()`), and `image` (a data URL,
omitted when indeterminate or `image: false`) is painted like a PDF page. It
restores the shown slide. `controller.motionState()` reports `{ reduced,
animationsOff, prefersReduced, source }` without changing any preference.
Prefer batched SVG paths for dense static maps instead of large duplicate
canvas backing stores. If PDF picture settlement cannot allocate either
scratch context, export reports an error rather than saving a partial picture;
both scratch canvases are released on success or failure.

Hidden slides retain DOM. Their CSS animations (including pseudo-elements)
pause, but JavaScript timers, independent rAF loops and Web Animations need
their own lifecycle discipline (`perf.md`). Entry CSS usually belongs under
`.active .demo-part`; the runtime forces layout before reactivation to restart
it. Check `CracktroDeck.reducedMotion()` in slide code and use
`@media (prefers-reduced-motion: reduce)` so Q and OS preferences both work.
`tick` still runs with motion off: draw a final frame once instead of looping.
Reduced motion removes animation, not presenter steps: a slide entered forward
still starts at step 0, and each `onNext` shows that step's finished frame
without a transition. Do not jump to the last step on entry.

## Deck toolbar buttons

Call `CracktroDeck.registerToolbarButton` from a deck script before or after
`create()` or `load()`. Each button sits directly in the dock, not inside a
slide or menu. Set `visibility` to `"show"` (normal stage, the default),
`"kiosk"` (automatic playback only), or `"both"`. The buttons follow the
dock's idle fade and Tab order and stay out of the kiosk lobby, reading
view, embeds, presenter window, recordings and print.

For example, a gh-aw deck can open its own full-screen workflow editor:

```js
const { h, registerToolbarButton } = CracktroDeck;
const editor = h("dialog", {
  "aria-label": "Workflow editor",
  style: { inset: 0, margin: 0, width: "100%", height: "100%", maxWidth: "none", maxHeight: "none" },
},
  h("button", { type: "button", onclick: () => editor.close() }, "Close"),
  h("textarea", { "aria-label": "Workflow source", autofocus: true, style: { width: "100%", height: "90%" } })
);
document.body.append(editor);
const unregister = registerToolbarButton({
  id: "workflow-editor",
  label: "Edit workflow",
  icon: ["M3 16 16 3 21 8 8 21H3Z"],
  visibility: "show",
  onClick: () => editor.showModal(),
});
```

Use a unique `id`, a nonempty `label` (tooltip and accessible name), and
an `icon` from `CracktroDeck.aw.icons` by name or an array of filled SVG
paths on a 24-unit grid. `onClick({ deck, button, mode })` runs in the user
gesture with the controller, triggering button and current `"show"` or
`"kiosk"` mode. A native modal dialog keeps editor keys and swipes out of
slide navigation and holds kiosk rotation until closed. The deck owns the
editor and its data. Call `unregister()` to remove the button.

## Accessibility settings and reading view

The first Tab reveals **Accessibility settings**; Enter opens the dialog and
focuses **Low vision reading view**. Further Tabs go through the slide, then
the dock in visual order: rows top to bottom, each left to right. The dock is
re-sorted when the width, kiosk mode or the tools on show move its buttons.
The slide dots are a pointer-only shortcut outside the Tab order; the slide
map, search and typed slide numbers reach the same slides. Escape that no
dialog, mode or focused widget uses (a graph clears its selection first)
releases focus, so deck keys work again; the next Tab resumes from that spot.
The slide map (G or
the dock grid button) also has an **Accessibility** entry. The grid icon sits
between Notes and Search and stays visible when the dark dock dims. The
Examples button hugs the last visible control in its row, moving left on
desktop only when Clear drawings is visible.

**Disable animations** in the dialog and Q update the same saved viewer
preference as `controller.motion(false)`. A `motion=0` link applies without
saving the preference.

Open reading view with `controller.setView("reading")` or
`?view=reading#slide-id`. `setView()` reads the mode; pass `"stage"` or use
**Back to stage** to return. The reflowing reader offers light and dark
palettes, authored captions, and labeled navigation. It keeps the current
slide and tour and pauses stage animation, audio and kiosk rotation without
changing the motion preference. Presenter windows and embeds stay in stage
mode. See `slides.md` for authoring equivalent reading content.

## Agentic source highlighting

Cracktro ships no syntax highlighter. You colour code yourself, as the agent,
by writing ANSI SGR escape codes (the codes a terminal uses) into the text, and
`CracktroDeck.ansi` renders them:

```js
const R = "\x1b[0m", K = "\x1b[38;5;203m", S = "\x1b[32m", C = "\x1b[2;3m";
const code = CracktroDeck.ansi([
  `${C}# runs on every push${R}`,
  `${K}on${R}: ${S}push${R}`,
  `${K}permissions${R}: ${S}read-all${R}`,
].join("\n"), { first: 12, mark: [13], label: "workflow.yml, lines 12-14" });
```

- Returns `pre.cr-ansi` with one `.cr-ansi-l[data-line]` per line. `first` adds
  line numbers (`.cr-ansi-n`) starting there; `mark` lists absolute line
  numbers rendered as `<mark>`; `label` sets an `aria-label`.
- Supported: `0` reset, `1` bold, `2` dim, `3` italic, `4`/`21` underline,
  `7` inverse, `9` strike-through, `22`-`29` resets, `30`-`37`/`90`-`97`
  foreground, `40`-`47`/`100`-`107` background, `39`/`49` default colours,
  `38;5;n`/`48;5;n` (256 colours) and `38;2;r;g;b`/`48;2;r;g;b` (truecolor).
  Style carries across lines until reset. Other escape sequences are dropped.
- The 16 base colours are `--cr-ansi-0` to `--cr-ansi-15` (GitHub dark);
  `--cr-ansi-fgd`/`--cr-ansi-bgd` are the default text and panel colours.
  Rules have zero specificity, so deck CSS overrides them. The panel stays
  dark in light bands.
- `CracktroDeck.ansi.strip(text)` removes the codes, for example to copy
  plain text.
- Evidence `lines` and reading-view `code` blocks may carry the same codes:
  both render them, and `refresh/evidence.mjs` ignores them when it compares
  lines with the pinned source.
- Build output text with DOM nodes only; never interpolate code into HTML.
- `verify/diagnose.mjs scan` warns `unhighlighted-code` on a multi-line `pre`
  or `code` block rendered in a single colour (`diagnose.md`).

## Reserved runtime CSS classes

Cracktro uses `cr-*` for many internal classes, but some runtime chrome
still uses unprefixed names. Do not reuse these names for authored elements
or target them with broad overrides. The table lists common collision points,
not an exhaustive list or a public styling API.

| Runtime feature | Reserved classes |
| --- | --- |
| Slide badges | `.proto` (research prototype), `.xbadge` (experimental) |
| Stage and overlays | `.stage`, `.wash`, `.notes`, `.cc` (captions), `.skt` (status toast), `.lby` (lobby), `.evd` (evidence dialog) |
| Navigation and status | `.progress`, `.dots`, `.drow`, `.arrows`, `.stp` (step indicator), `.vnb` (examples button), `.tourp` |
| Dock controls | `.snd` (sound), `.fzb`, `.smb`, `.ntb`, `.ksb`, `.ccb`, `.vcb`, `.pwb`, `.wzb`, `.shb`, `.tmb`, `.drb`, `.ink-pad`, `.cr-toolbar`, `.cr-dock-action` |
| Viewer mode and state | `.light`, `.compact-nav`, `.nav-idle`, `.kiosk`, `.embed`, `.presenter`, `.motion-off`, `.inking`, `.zooming`, `.touring` |

Keep intentional slide hooks such as `.slide`, `.active`, `.leaving`,
`.bh`, `.ch`, `.kicker`, and `.line` in their documented roles. Leave
the `fm-*` (flows), `cn-*` (concepts), `cw-*` (crew), `hs-*` (history),
and `ac-*` (activity) class families to the helpers that generate them.

Shared deck CSS and slide-module CSS both apply document-wide. Pick an unused
deck- or slide-specific prefix for your classes and keyframes, and scope
selectors to your own elements: use `.demo-status .demo-badge` rather than
`.proto` or `.slide .proto`. The latter still matches runtime badges inside
slides, and slide scoping alone cannot protect an authored element from
runtime rules that already target its class. Avoid unscoped
element rules such as `text`, `svg`, or `button` and state rules such as
`.on`, `.off`, or `.head`; they can affect helpers and chrome.
For slide-local styles, prefix every class and keyframe with that slide's id,
for example `s-<slide-id>-label` and `s-<slide-id>-pulse`; a class such as
`.ac` can collide with a deck-wide selector even when its markup belongs to one
slide.

## CSS layout pitfalls

- `grid-template-rows: none` clears explicit tracks; it does **not** disable
  Grid or prevent implicit `auto` rows stretching. Choose explicit tracks,
  set `align-content: start` when appropriate, or switch the layout to flex.
- Lengths need units: `grid-auto-rows: 120px`, not `120`. The same applies
  when passing CSS strings through `h(..., { style: ... })`. For a shrinkable
  body track use `minmax(0, 1fr)` and `min-height: 0`; verify that fixed pixel
  rows plus gaps/padding fit the 1920×1080 frame.
- `:not(.lbl)` excludes only elements carrying the exact `lbl` class; it does
  not exclude `.demo-lbl`, descendants with a label or every SVG text node.
  A rule like `text:not(.lbl)` can accidentally style labels you meant to
  protect. Use explicit prefixed label/body selectors and inspect the
  computed style rather than broadening the selector.
- SVG `text-anchor="start"` is a presentation attribute: a matching CSS
  `text-anchor: middle` rule overrides it. Scope text rules and set the intended
  anchor on a specific label class (or deliberately inline); inspect computed
  `text-anchor` before moving coordinates to compensate.
- Typography comes from `var(--sans)`, `var(--display)`, `var(--mono)` and
  `"wdth" var(--wdth)`; canvas text uses `CracktroDeck.font(role)`.

## SVG icons and workflow builders

`aw.icon(name, x, y, size, fill?)` returns an SVG group centered at `(x, y)`;
the default fill is `#f0f6fc`, while `null` or `""` inherits. `aw.iconSvg(name,
fill?)` returns a standalone SVG. Accepted names are the `AwIconName` union:

```text
copilot claude codex pi agy
tag comment pr issue repo discussion tasklist stopwatch merge person
calendar key lock repoLocked github globe package xCircle shieldCheck
file star branch check
```

These are Cracktro's exact keys, not arbitrary Octicon package names.
For example, use `pr`, not `git-pull-request`, and `repoLocked`, not
`repo-locked`. Both icon builders throw on unknown names. Inspect
`Object.keys(CracktroDeck.aw.icons)` for the loaded runtime version.

The drawing builders return SVG elements or document fragments. Append them
directly or pass them as children of `aw.svg`. When updating older decks,
replace string interpolation and `.join("")` with child nodes or arrays of nodes.
Pass labels as plain text; escaping them first will display literal entities. `aw.svg` and `iconSvg`
do not supply width/height: use a sized wrapper and size its inner SVG.
`h()` sets DOM properties when they exist; pass CSS custom properties as
`{ "--w": "40%" }` or inside `style`.

Prefer the shared builders to hand-drawn engine discs or clip paths:
`agent`, `badge`, `developer`/`maintainer`/`contributor`, `avatarClip`, `box`,
`pill`, `chip`, `wire`, `arrow`/`arrows`, `svg`, `ease` and `esc`.
Hand-drawn arrowheads must follow their shaft's end tangent; see `arrows.md` and lint them
with `verify/arrows.mjs`.
`pickEngine()` follows the layout's workflow/random mode unless the open tour
fixes an `engine` (see Tours); `who` and `crew`
follow its mascots/GitHub people policy (`content-rules.md`).

### Animated processes

- `aw.lanes(rows, { id, width, height })` draws swimlane headers from
  `[x0, x1, title]`; lane ids are `<id><index>` and light with `.on`.
- `aw.edges(rows, { prefix | marker, id })` draws `.fm-wire` paths from
  `[id, svgPath, class, label, lx, ly, anchor, labelClass]`. Labels light while
  their edge is `.hot`; pass labels as plain text.
- `aw.process({ svg, seq, ... })` loops `[edgeId|null, nodeOnArrival,
  durationMs?]` entries `CracktroDeck.animationLoops()` times (default 8), then
  holds the last frame of the final
  cycle (until `reset()`). Default `start` is 900 ms, `step` 1000 ms, `hold`
  1200 ms and arrival fraction `arrive` 0.8. The cycle is
  `start + sum(entry duration || step) + hold`, not always
  `start + seq.length * step + hold`. Read `flow.cycle` rather than duplicating
  that calculation. Call `reset()` in `enter` and `tick(t)` in `tick`.
- `lane` maps nodes to lane indices; `lanePrefix` resolves their ids.
  A null edge or one named in `stages` is a custom stage. `resolve`, `still`
  and hooks (`onCycle`, `onFrame`, `onMove`, `onArrive`, `onRest`, `onLight`)
  carry slide-specific drawing.
- A process clears its `clear` classes (default `.on`, `.hot`) across the SVG
  each cycle. Keep persistent counters outside those classes. Scope DOM
  queries to the slide's SVG, since other slides may reuse node ids.
- `aw.cues({ svg, dot, pop })` supports branching scripts. Start a cycle with
  `const { at, flight } = cues.clear()`, schedule `at(ms, fn)` and
  `flight(ms, edgeId, durationMs, colour, k)`, then call `cues.play(elapsed)`.
  The slide owns restart rules and any manual steps.

## Themes, sound and audio isolation

`THEME[group]` controls a band's canvas, header and music:
`{ base, pal, grid, ang, cell, accent, light?, blend?, red?, music, prog }`.
`create({ scheme: "light" })` starts every band from the light default
instead of the dark one. `scheme: "auto"` (default) follows `prefers-color-scheme`; in
light mode (also forced by a skin with `scheme: "light"`) a dark-authored band
takes a derived light theme and its deck CSS, inline and SVG colours are
mirrored (`theme.md` Light decks and colour schemes).
`ang` is in **radians** (the starter converts degrees).
`prog[step % prog.length]` transposes music in semitones along the band.
`light` changes text/chrome treatment; `blend: "multiply"` tints a light
canvas with the glows; `red` enables security-wash staging.
Keep contrast against the brightest glow overlap, not just the base.

Skins overlay theme data in order: band theme, `skin.band`, `skin.dark` or
`skin.light`, then `skin.bands[group]`; `fixed` theme keys resist overrides.
T/Shift+T cycles skins; link `skin=...` and `aw-skin` storage select one.
Saved viewer preferences (`aw-*`, `cracktro-*` in localStorage) are keyed with
the first path segment, `aw-skin@/repo/`, because GitHub Pages serves every
project site of an owner from one origin; a site-root deck keeps bare names.
Skin typography/tokens/sound are overlays too (`theme.md`).

Prefer `CracktroDeck.synth({ music, sounds, ... })` for the `sound` passed to
`create`. Event lists use runtime voices (`tone`, `bell`, `pad`, `osc`,
`click`, etc.), or kit functions schedule through `K.cue`, `K.play` and
`K.schedule`; see `SynthDef`/`SynthKit` in the declaration file.

Here `K` is the kit received by `synth(K => ({ ... }))`, not the returned sound:

| API | Contract |
|---|---|
| `sfx.<name>(...args)` | A named `sounds` entry: event list or callback `(t, ...args)`. Uses the 15-second cue window unless `{ always: true }`; optional `gap` throttles repeats in seconds. |
| `K.play(fn)` | Unless muted, initializes/resumes audio and calls `fn(t)` at audio-context time + 0.01 seconds; no cue-window limit. |
| `K.cue(fn)` | Like `play`, but drops calls more than 15 seconds after the last slide change or step. |
| `K.schedule(events, t)` | Schedules events at absolute audio time `t` plus each event's `at`; it does not initialize audio or check mute. Call inside `play`/`cue`, not with a slide-clock timestamp. |

Audio times, durations and event offsets are **seconds**, unlike slide `tick(t)`.

The persistent `master` feeds compressor/delay; `out` is a replaceable
per-slide bus. Every slide change calls `cut()`, fading and replacing `out`
so themes cannot leak. New slide sounds belong on `out`; only intentionally
persistent audio (such as techno) uses `master`. Timer ticks/rings use the
echo-free `dry` bus and `play`, not a slide-scoped cue.

Audio unlock happens on a user gesture, respecting persisted mute.
M toggles sound; a slide's optional `techno: 0..1` controls the built-in bed
until the next slide without it. Keep custom `Sound` implementations aligned
with the declared interface.

## Tours, presentation and overlays

`tours` maps names to `{ title, summary, bands?, slides?, engine? }`; list a column
head when including its examples. Unknown ids/groups and orphan examples
warn. `#id&tour=name` opens a tour; custom views use the share/map builder.

A tour stop should show content, not a band's title. Listing a group in
`bands` also pulls in its generated header slide, so a tour spends a stop on
a title card. In a short tour (about 10 stops or fewer) list content slide
ids in `slides` only: no `bands` entries and no header ids. Keep `bands` for
long tours that cover whole bands, where headers help the audience keep
their place. Build checks warn when a tour lists a band header id, or when
its `bands` bring headers into a tour of 10 stops or fewer.
Leaving a tour by a jump parks its current slide; B resumes it, X forgets it.

A tour's optional `engine` (`codex`, `claude`, `copilot`, `pi` or `agy`)
fixes the agent type while the deck is opened on it: `aw.pickEngine()` returns
that engine in both workflow and random modes, and `aw.tourEngine()` reports
it. Explicit engines (e.g. a Copilot coding agent's `engine: "copilot"`) stay.
Slides draw their engines once, so starting or forgetting a tour whose engine
differs from the loaded one reloads the deck on the new link; a jump out of
the tour keeps the loaded engine until X. PDF/video export of another tour
uses the loaded engine. An unknown engine warns and fixes nothing.

### Slide locks

Set `lock` on a slide returned by `build()` or supplied through
`config.slides`. Give it a stable `id` (registered modules inherit theirs).
Choose one or combine them; all configured requirements must be met:

- `lock: { notBefore: "2027-12-01" }`: opens at midnight UTC on December 1,
  for example as one day in an Advent calendar.
- `lock: { afterSlides: ["intro", "example"] }`: opens after both slides have
  been shown unlocked, in any order. No tour is required.
- `lock: { tour: "intro" }`: opens after every stop has been visited in the
  named tour. Jumping to the last stop alone does not count.

A locked slide keeps its navigation slot but shows a padlock, the unlock
requirements, and a **Start tour** button when applicable. Required slide
visits and completed tours are saved for that deck page in the current browser.
An unfinished tour survives detours but not a page reload. When progress
unlocks content, the deck reloads on the current slide. Reload a deck left open
across a date boundary to pick up newly available slides.

Reading mode, search, captions, voice, and captures/exports use the placeholder
while the slide is locked. This is a presentation gate, not access control:
the slide builders and public deck assets still ship to the browser. Do not
publish confidential or embargoed content behind a slide lock.

S opens sharing (links, embed, PDF and video). Kiosk launch links open a
gesture-gated lobby before starting audio/fullscreen. K rotates main-line
slides; captions and voice are optional integrations. P opens a linked
presenter window; its paired audience/presenter state synchronizes navigation,
steps, ink and evidence panels. Embedded slides (`embed=1`) hide chrome and
autoplay locally without modifying saved mute state.

N opens speaker notes; Ctrl+1/2/3 provide zoom, drawing and timer. The break
timer also has a dock button beside share, kept in kiosk mode. In a
`scheme: "auto"` deck the slide map bar has a switch labelled with the mode it
turns on (Light mode or Dark mode).
Leaving zoom erases the arrows and boxes on the slide (and on any slide drawn
on while zoomed), as in ZoomIt.
Evidence opens from the flow node that represents its source (`evidence` on
`aw.agent`, `aw.person`, `aw.developer`/`maintainer`/`contributor`, or `aw.box`)
or a `CracktroDeck.evidence` button; a slide's `evidence`
config is deprecated (still rendered, `create` warns);
the phone dialog is `CracktroDeck.phone`. Both hold deck interaction while
open. New controls need a title/shortcut, accessible name and keyboard
behavior; runtime key changes also update its keyboard-map documentation.

Evidence accepts only these `kind` values and link targets:

| Kind | `href` |
|---|---|
| `yaml`, `markdown` | GitHub `/blob/<full-40-hex-SHA>/<path>?plain=1#L<first>-L<last>` matching the complete excerpt (single-line `#L<n>` allowed). |
| `issue`, `pull` | GitHub `/issues/<n>` or `/pull/<n>`, respectively. |
| `comment` | GitHub `/issues/<n>#issuecomment-<id>` or `/pull/<n>#issuecomment-<id>`. |
| `review` | GitHub `/pull/<n>#discussion_r<id>` (a review comment, not a whole review). |
| `discussion` | GitHub `/discussions/<n>`, optionally `#discussioncomment-<id>`. |
| `diff`, `run` | An HTTPS source URL; the runtime does not enforce a particular path. Link the actual diff or recorded run. |

All require `title`, nonempty string-array `lines`, 1-based `first`, and any
`mark` entries within the excerpt. Only generated-item kinds (`issue`, `pull`,
`comment`, `review`, `discussion`) accept `outcome` and nested pinned `source`.
Use `pull`, not `pr`, and `markdown`, not `md`; see `Evidence` in `runtime.d.ts`.

## Desktop layout in narrow preview panes

`create({ forceDesktop: true })` uses the design width/height as a virtual CSS
viewport. A link can instead set `?viewport=1920x1080` (or `&viewport=...` when
a query already exists). Valid axes are 320–16384 px; it does not change the
slide's design `width`/`height` or normal stage scaling.

This remaps accessible CSSOM width/height media features expressed in px
(including min/max and forward ranges) and orientation, including styles
inserted later into the head. It is not a full browser viewport emulator:
unsupported media queries, cross-origin stylesheets and JavaScript
`matchMedia` keep normal behavior. Mobile viewport metadata is set too.
Without the option/link parameter, responsive behavior is unchanged.

## Drive a deck with WebMCP

Normal deck pages register these tools automatically through the browser's
[WebMCP API](https://developer.chrome.com/docs/ai/webmcp/). Open the deck on
HTTPS or localhost in a WebMCP-enabled browser, then use its agent to discover
the tools on that tab. In Chrome, enable `chrome://flags/#enable-webmcp-testing`
for local use, and inspect or try the tools in
[DevTools → Application → WebMCP](https://developer.chrome.com/docs/devtools/application/webmcp/).
For agents already using Chrome DevTools MCP, enable
`--categoryExperimentalWebmcp` to discover and call the tools. Cracktro itself
requires no separate MCP server, package, or deck configuration. Embeds,
presenter windows, and browsers without the API do not register tools.

| Tool | Behavior |
| --- | --- |
| `cracktro_list_slides` | List slide IDs, headings, current-view membership, and named tours with their slide IDs. |
| `cracktro_get_state` | Read the current slide and steps, whether the deck has settled, and the active display mode, tour, captions, and kiosk state. |
| `cracktro_snap_slide` | Return the current stage slide as an `image/png` content block (base64, up to 1280 px on the longest side). Keeps the current reveal step and leaves out browser chrome, dialogs, and speaker notes. |
| `cracktro_navigate` | Use `next`, `previous`, `step_forward`, `step_backward`, or `jump` with a `slideId`. Steps behave like stage arrow keys; skipping steps uses normal stage or reading-view navigation. Jumping outside a tour leaves it. |
| `cracktro_set_tour` | Start a tour by `name` or pass `null` to clear the filter. |
| `cracktro_set_mode` | Switch `mode` to `stage` or `reading` without saving a preference. |
| `cracktro_set_captions` | Set `enabled` to turn stage captions on or off. Turning them on starts auto-advancing kiosk mode; turning them off does not stop it. Reading view already includes any authored captions. |

Mutation tools return the settled deck state. While a dialog, export, or
staged transition is active, wait before changing the deck. WebMCP does not
expose editing, PDF or video exports, or speaker notes.

Game diagnostics are owned by the [Repotown release](repotown.md), which
registers `repotown_city_state` and `repotown_city_query` with `?diagnose`.
The former `cracktro_city_*` names are removed.

Snapshots use the same slide renderer as PDF export, not browser screen
sharing. They require stage mode, do not download a file, and do not advance
the deck. Clients that show only JSON can decode the image block's `data`
field as base64 PNG. If a slide changes during capture, retry on the new slide.

## Settled state and screenshot automation

Use the controller instead of fixed transition sleeps:

```js
const deck = CracktroDeck.deck();
deck.go(deck.list().find(slide => slide.id === "review-loop").index, { restart: true });
await deck.whenSettled({ timeout: 10000 });
const state = deck.state();
// { index, id, steps: [done, total] | null, revision, settled }
const consumed = deck.step(1); // true only for an actual in-slide step
await deck.whenSettled();
```

`whenSettled()` defaults to 10 seconds and rejects on timeout. It waits for
loader removal, fonts, current-slide images and finite stage/wash/progress
animations, plus any finite positive `slide.remaining()` reaching zero, then
two quiet frames. `window` also receives
`cracktro:settled`, whose `CustomEvent.detail` has the same state shape.
Infinite animation and JavaScript slide clocks are **not frozen**; use Q,
reduced motion or slide-specific still-state logic for a still image.
Embedded preview panels can throttle animation frames enough to cause
`whenSettled()` to time out even when a slide eventually settles. For reliable
captures in that situation, prefer the headless screenshot CLI below.

An optional screenshot CLI uses these contracts:

```bash
node <skill-dir>/verify/shoot.mjs \
  "http://127.0.0.1:4329/<deck-relative-to-serve>/" \
  title,review-loop --out screenshots --timeout 10000 --max-steps 1000
```

Omit ids for all slides. It captures the initial frame and every step
actually consumed by `onNext`, at 1280×720 with reduced motion and forward
restart for every selected slide. Kiosk/embed/presenter launch flags are
removed from the input URL; skin/viewport options are preserved, and tours
are off. `--max-steps` is a safety bound, not a guessed press count. Current output
is a viewport PNG, including visible chrome; use a `.stage` element capture
for chrome-free PR images. Keep captures uncommitted.

The CLI uses an existing `playwright`, `@playwright/test` or `playwright-core`
installation from the project, skill location or global npm root (including
`@playwright/cli`); it installs nothing. For final-build, chrome-free captures
or a README gallery, see [readme-gallery.md](readme-gallery.md).
Set `CHROME_PATH` for an existing browser (`playwright-core` needs one);
`CRACKTRO_SHOOT_CHROME_ARGS` optionally supplies launch flags. `--help` works
without browser packages. Report missing package/browser prerequisites
separately from successful Node tests.
