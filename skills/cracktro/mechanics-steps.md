---
keywords: navigation, keyboard, touch, steps, reveal, stepper, step-count-sync, data-step, timed steps, Shift+I
---

# Cracktro mechanics: navigation and steps

Part of [Cracktro deck mechanics](mechanics.md).

## Navigation and steps

| Input | Effect |
|---|---|
| Cmd+Left/Right (macOS), Alt+Left/Right (Windows/Linux), dock previous/next, horizontal swipe in grid | Change slides without running steps. On a spatial overview, modified arrows turn spreads. |
| Space/Enter, Backspace in a live slide; Right/Left in grid | Call `onNext`/`onPrev` first; `true` consumes the key, otherwise navigate along the main line, skipping column examples. |
| Up/Down | Walk a column's head and examples; outside a column or past its ends, change bands. Down lands at the next band's start; Up keeps the main-line position, clamped to the shorter band. |
| PageUp/PageDown, Shift+Up/Down | Change bands. |
| U | Return from an example to its head. |
| Shift+Home | First slide of the band. |
| Digits then Enter | Jump by position (prefer search or stable hashes for durable references). |
| G, two-finger pinch in | Open the map (browser-zoomed pages keep native pinch). |
| I | Switch [grid and spatial layouts](mechanics-spatial.md) without leaving the current slide or build. |
| Left/Right or horizontal swipe in spatial layout | Zoom out to the full spread and move the cursor one visible slide without advancing the story. Shift+Left/Right turns a whole spread. |
| Space/Enter on a spread, Esc in a panel | Open the highlighted panel without consuming a build, or zoom out to its spread. Click a panel to open it directly. Shift+I toggles zoom. |
| Tap on touch | Next step without leaving the slide. |

Header and map tiles jump explicitly; canvas clicks do not advance. Notes,
dialogs and form fields keep native gestures.

**Step contract.**

- A slide with `onNext` or `onPrev` must supply all four hooks:
  `enter(dir)`, `onNext()`, `onPrev()` and `steps(): [done, total]`.
  Set the first state on forward entry and the final state when `dir < 0`.
  Spread the [stepper example](#stepper) to get all four hooks.
- `total` counts **consumable presses**, not nodes, cards, edges or events.
- Keep `done < total` exactly while `onNext()` would return `true`; the next
  press after completion navigates.
- Toolbar pips (or `done/total` above 12) and the presenter readout use it.
- When spreading or wrapping a stepped slide, keep all four hooks together;
  overriding navigation means updating the count. Helpers
  with differently named methods need explicit wiring (see `aw.history` below).
- A stepped slide whose focused content keeps ←/→ (a graph viewer panning) sets
  `stepNav: true`: the dock adds previous/next step buttons running the same
  steps, disabled at either end.
- **Auto-step.** A slide left alone plays its steps on its own, one `onNext`
  every 10 s (after any `remaining()` autoplay), so its full content
  eventually shows; it stops at the last step and never changes slide. The
  first manual move within the slide (Right/Left, tap, step buttons,
  `controller.step()`, a linked window's step) or a pointer press on its
  content stops it until the slide is entered again. Set `autoStep` in
  `CracktroDeck.create` to change the interval (ms, minimum 500) or `false` to
  turn it off; `autostep=<ms>` in the URL overrides it. It waits while a
  dialog, ink, zoom, a whole spread, the timer or a hidden tab is active, and is off under
  automation (`navigator.webdriver`) unless the URL asks for it. Kiosk and
  embed modes keep their own stepping. Steps that must wait for the
  presenter (quiz answers) need their own guard, or the deck sets
  `autoStep: false`.
- For a sequence that plays automatically, use the [lifecycle and clock](mechanics-lifecycle.md) without
  `onNext`, `onPrev` or `steps`, and set `#### Steps` to `none` in `slides.md`.
  Listing `#### Steps` bullets in `slides.md` when the slide JS defines zero step hooks
  fails `slides/step-count-sync` in `build/lint.js`; either wire `stepper(N)` / `reveal`
  in JS or change `#### Steps` to `none`.
- Consumed steps are announced to screen readers once settled. When newly
  visible text does not convey a step, supply
  `describe(step, total, direction)` or a `slides.md` `#### Steps` list
  (`a11y.md` "Time-aware step descriptions").
- Every step and animation sub-step is addressable as
  `<id>@<step>[.<sub>|+<ms>]` for diagnostics (`diagnose.md`).

### Boxes and changing readouts

Show the first box, card or choice on entry. Reveal or activate one meaningful
case per Next; reverse on Back. Never require clicking each box. Sync shortcuts
with the step and indicator so Next follows the selection. Don't force a press
per card for simultaneous comparisons or optional exploration.

Animate replacement text in a shared readout. Use brief console typing for
short traces, statuses and quiz answers. Reserve final space and expose whole
sentences to assistive technology, never character announcements. Replace,
don't queue, reveals on rapid presses. Show full text immediately under
reduced motion and `still()`. Typing alone is feedback, not live visualization;
classify animation as `none` without other visual motion.

For example, mount a fresh line on each step so its finite, scoped animation
restarts. A clip preserves layout and leaves the entire line in the
accessibility tree. This example uses short, single-line monospace text; for
wrapping prose, use a reveal that follows line order.

```js
window.CracktroDeck.slide({
  id: "run-readout",
  scope: true,
  css: `
    .run-boxes { display: flex; gap: 24px; padding: 0; }
    .run-boxes li { list-style: none; border: 2px solid currentColor; padding: 12px 24px; }
    .run-boxes li[aria-current="step"] { outline: 3px solid currentColor; outline-offset: 3px; }
    .run-line { display: inline-block; font: inherit; font-family: var(--mono); }
    .run-line.run-type { animation: run-type 420ms steps(var(--chars), end) both; }
    @keyframes run-type { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
    @media (prefers-reduced-motion: reduce) { .run-line.run-type { animation: none; } }
  `,
  build: ({ h, stepper }) => {
    const lines = ["Waiting for input", "Input bound", "Result verified"];
    const boxes = ["Wait", "Bind", "Verify"].map(label => h("li", {}, label));
    let current = 0;
    const readout = h("p");
    const el = h("section", { class: "slide" }, h("h2", {}, "Follow the run"),
      h("ol", { class: "run-boxes" }, ...boxes), readout);
    return {
      el, group: "story",
      ...stepper(lines.length - 1, {
        el, describe: lines.slice(1),
        onStep(i, total, { instant }) {
          const animate = !instant && i !== current;
          current = i;
          boxes.forEach((box, j) => box.setAttribute("aria-current", i === j ? "step" : "false"));
          const line = lines[i];
          readout.replaceChildren(h("span", {
            class: animate ? "run-line run-type" : "run-line",
            style: `--chars:${line.length}`,
          }, line));
        },
      }),
    };
  },
});
```

### Opt-in per-step emphasis

`CracktroDeck.reveal(el, n = 0)` (also `reveal` in builder/kit services) drives
descendants marked `data-step="k"` (nonnegative integers, `0..n`). `n` counts
presses, not elements; items may share a step.

```js
build: ({ h, reveal }) => {
  const el = h("section", { class: "slide" },
    h("h2", {}, "A readable build"),
    h("div", { "data-step": 1 }, "First idea"),
    h("div", { "data-step": 2 }, "Second idea"));
  return { group: "story", el, ...reveal(el, 2) };
}
```

- Returns `enter(dir)`, `onNext()`, `onPrev()`, `steps(): [done, n]`,
  `still()` and `reset(dir = 1)`. Spread it before custom hooks and delegate to
  its method when overriding one.
- Forward entry/reset starts at 0, negative at `n`; `still()` jumps
  synchronously to `n` (PDF/static export). Next/previous return `false` at the
  bounds.
- It installs no listeners and does not infer steps or change existing
  `steps()` helpers.
- Each item gets `cr-reveal-item` plus one of `cr-reveal-future` (dimmed),
  `cr-reveal-current` (outlined/lifted) or `cr-reveal-previous` (full opacity,
  no lift).
- `n` omitted or 0: **all items current and visible**, regardless of markers;
  no presses consumed. Unmarked content is untouched.
- Only classes change, not focusability or ARIA visibility: future content is
  dimmed, not hidden. Markup must exist before construction; invalid
  counts/markers throw. Deck CSS can override the prefixed styles. Reduced
  motion (OS or Q) removes transitions and lift, not states.
- Mirrors the step as `el.dataset.step`, so CSS can key on
  `.my-slide[data-step="3"]`.
- `data-lit="1 3"` (space-separated steps, `0..n`) adds `cr-reveal-lit`
  exactly at those steps, e.g. to light a code line and the stage part it
  powers. The runtime ships no style for it.
- `figure: { el: figure, labels }` sets that element's `aria-label` before
  `onStep` on every paint: one nonblank string per state, `labels[0]` (opening)
  through `labels[n]` (finished). It does not announce; use `describe` (a
  callback, or an array starting at the first press, `describe[0]`).
- `onStep(step, total, meta)` runs after every change (construction,
  `enter`/`reset`, next, prev, `still`); use it instead of re-wrapping hooks.
  The construction call runs inside `stepper(...)`: build every element
  `onStep` touches first, or a later `const el` throws a temporal-dead-zone error.
- `#### Steps` lists one item per advance, matching the declared total:
  `stepper(2)`, `reveal(el, 2)` or `steps: () => [i, 2]` each need two items.
  State 0 is the opening frame and gets no item. Lint `slides/step-count-sync`
  checks the count. Smoke, walk, overflow and liveness pass a mismatch.

```js
const el = h("section", { class: "slide fig" },
  h("pre", {}, h("span", { "data-lit": "1" }, "id: …"), h("span", { "data-lit": "2 3" }, "group: …")),
  figure);
const aria = ["Empty board", "Id set", "Group set", "Both set"];
return { group: "story", el, ...reveal(el, 3, { figure: { el: figure, labels: aria } }) };
```

### Stepper

State machine without `data-step` classes →
`CracktroDeck.stepper(total, { onStep, describe, el })` (`stepper` in
`build`/`kit`). Provides `enter(dir)` (`0` forward, `total` backward),
`onNext()`, `onPrev()`, `steps(): [i, total]`, `still()` (jumps to `total`),
`reset(dir)` and `current()`:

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

**Timed steps.** Overlapping cues → load
`<script type="module" src="./scenes.js"></script>` between `runtime.js` and slide
scripts. Rerun scaffold (detects script or `CracktroScenes`; explicit:
`--with scenes`). Ordinary reveals → `reveal`.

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

- Each entry names cues local to that step; `delay` (default 0) and `duration`
  are ms; duration 0 switches at the delay.
- `render` must draw the whole frame from the step and each cue's linear 0–1
  progress, never relying on earlier renders.
- The deck drives `tick`; `remaining()` tracks the last cue to finish.
- Next advances immediately unless `finishOnNext: true`, which spends a press
  finishing an active step. Prev, backward entry and reduced motion show
  completed steps; `still()` draws the completed final step; forward entry
  starts over.

Helper step contracts differ:

- `aw.history` has one stop per event **plus a final end stop** (N events →
  N+1 stops); use `history.steps()`, not `events.length`. Stopping autoplay
  consumes a press. `reset(1)` starts before the first event, `reset(-1)` at
  the end. A toggles autoplay; `.` jumps to the end. Wire it explicitly:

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

- `aw.process` and `aw.cues` animate a timeline/cue sheet with no `onNext`
  contract or press count; a stepped wrapper reports its own consumed steps.
- `aw.tiles`, `aw.race` and `aw.crew` are visual only. `aw.activity.show(date)`
  paints a count grid up to a date without consuming presses; sync it from the
  owning slide or `history`'s `onProgress`.

Controls that stop keydown propagation can pass a deck shortcut to
`CracktroDeck.deck().handleKey(event)` before consuming the event. Don't
forward events that already bubble to the window or call this from a slide's
`onKey`, which is itself part of the deck's key handler.

Controller: `CracktroDeck.deck().step(direction = 1)` follows grid Right/Left
and returns `true` only when a slide hook consumed the step. `next()`/`prev()`
skip in-slide steps. On a whole spread all three browse spreads instead.
`go(index, { restart: true })` replays forward `enter(1)`, even
on the current slide or moving backwards; plain `go(index)` keeps
direction-dependent entry. Kiosk mode wrapping from the last slide to the first
also enters forward, so the first slide's steps replay from `0`.
