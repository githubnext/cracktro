# Cracktro mechanics: connectors, icons and diagram builders

Part of [Cracktro deck mechanics](mechanics.md).

## HTML card connectors (opt-in)

Slide builders and `kit(services)` receive
`connect(container, pairs, { shape = "straight", step = pairs.length })`, where
`pairs` is an array of `[fromElement, toElement]` HTML descendants of
`container`. (`aw.wire()` is the SVG-path equivalent.)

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

- `links.el` is a decorative, pointer-transparent SVG overlay outside
  flex/grid layout. Lines join facing edge centres on the dominant axis;
  `shape: "curve"` uses a cubic Bezier.
- Measurement handles stage scaling, nested offset parents, borders and
  padding. A static container is made `position: relative` until its last
  handle is destroyed. Rotated/skewed containers or cards are unsupported;
  hidden/zero-size endpoints get no path.
- `links.step(n)` (nonnegative integer) shows the first `n` pairs and persists
  across redraws, including a hidden slide becoming visible.
- Container/endpoint/window resize and descendant scroll trigger a coalesced
  redraw. Call `links.redraw()` after position-only changes (reordering
  same-size grid cells, translating a card) or from `tick` while positions
  animate.
- Endpoints are fixed at creation; destroy and recreate to change pairs.
- Lines use `currentColor` and an animated dash; restyle with `.cr-connect` /
  `.cr-connect-line`. Reduced motion (OS or Q) stops only the dash.
- The overlay carries no semantics: keep labels and a reading equivalent in the
  slide content.
- Observation starts at creation, even before attachment. `stop()` disconnects
  observers/listeners and animation but keeps overlay and step; `start()`
  resumes and redraws; `destroy()` removes the overlay, is idempotent and
  cannot restart. There is no automatic slide-leave hook: call these yourself.

## SVG icons and workflow builders

`aw.icon(name, x, y, size, fill?)` returns an SVG group centered at `(x, y)`
(default fill `#f0f6fc`; `null` or `""` inherits). `aw.iconSvg(name, fill?)`
returns a standalone SVG. Names are the `AwIconName` union:

```text
copilot claude codex pi agy
tag comment pr issue repo discussion tasklist stopwatch merge person
calendar key lock repoLocked github globe package xCircle shieldCheck
file star branch check
```

- These are Cracktro keys, not Octicon names: `pr`, not `git-pull-request`;
  `repoLocked`, not `repo-locked`. Unknown names throw. Check
  `Object.keys(CracktroDeck.aw.icons)` for the loaded runtime.
- Builders return SVG elements or fragments: append them or pass them as
  children of `aw.svg`. When updating older decks, replace string interpolation
  and `.join("")` with nodes.
- Pass labels as plain text; pre-escaping shows literal entities.
- `aw.svg` and `iconSvg` set no width/height: size a wrapper and its inner SVG.
- `h()` sets DOM properties when they exist; pass CSS custom properties as
  `{ "--w": "40%" }` or inside `style`.
- Prefer the shared builders to hand-drawn discs or clip paths: `agent`,
  `badge`, `developer`/`maintainer`/`contributor`, `avatarClip`, `box`, `pill`,
  `chip`, `wire`, `arrow`/`arrows`, `svg`, `ease`, `esc`.
- Hand-drawn arrowheads must follow the shaft's end tangent (`arrows.md`; lint
  with `verify/arrows.mjs`).
- `pickEngine()` follows the layout's workflow/random mode unless the open tour
  fixes an `engine` (see [Tours](mechanics-ui.md#tours-presentation-and-overlays)); `who` and
  `crew` follow its mascots/GitHub people policy (`content-rules.md`).

### Animated processes

- `aw.lanes(rows, { id, width, height })` draws swimlane headers from
  `[x0, x1, title]`; lane ids are `<id><index>` and light with `.on`.
- `aw.edges(rows, { prefix | marker, id })` draws `.fm-wire` paths from
  `[id, svgPath, class, label, lx, ly, anchor, labelClass]`. Labels light while
  their edge is `.hot`; pass labels as plain text.
- `aw.process({ svg, seq, ... })` loops `[edgeId|null, nodeOnArrival,
  durationMs?]` entries `CracktroDeck.animationLoops()` times (default 8), then
  holds the final cycle's last frame until `reset()`. Defaults: `start` 900 ms,
  `step` 1000 ms, `hold` 1200 ms, arrival fraction `arrive` 0.8. The cycle is
  `start + sum(entry duration || step) + hold`; read `flow.cycle` instead of
  computing it. Call `reset()` in `enter` and `tick(t)` in `tick`.
- `lane` maps nodes to lane indices; `lanePrefix` resolves their ids. A null
  edge or one named in `stages` is a custom stage. `resolve`, `still` and hooks
  (`onCycle`, `onFrame`, `onMove`, `onArrive`, `onRest`, `onLight`) carry
  slide-specific drawing.
- Each cycle clears its `clear` classes (default `.on`, `.hot`) across the SVG;
  keep persistent counters outside them. Scope DOM queries to the slide's SVG
  (other slides may reuse node ids).
- `aw.cues({ svg, dot, pop })` supports branching scripts: start a cycle with
  `const { at, flight } = cues.clear()`, schedule `at(ms, fn)` and
  `flight(ms, edgeId, durationMs, colour, k)`, then call `cues.play(elapsed)`.
  The slide owns restart rules and any manual steps.
