---
keywords: kinetic, code storytelling, choreography, FLIP, line diff, seek, playback, animated snippets
---

# Kinetic code storytelling

Use `engine/kinetic.js` (`window.CracktroKinetic`) for evolving code, cross-file calls,
source-to-output links or synchronized traces. Declare **panels** (code, text, trace,
diagram) and **beats** (one per press); leave animation and lifecycle to the engine.
For a static listing use a plain code slide. [Design rationale](kinetic/research.md).

## Load and author

Reference `CracktroKinetic` or `kinetic.js`, or scaffold with `--with kinetic`.
Load `kinetic.js` in `index.html` after `runtime.js` and before slide scripts:

```html
<script type="module" src="./runtime.js"></script>
<script type="module" src="./kinetic.js"></script>
<script type="module" src="./deck/compile-story.js"></script>
```

A whole slide in one call:

```js
const K = window.CracktroKinetic;
K.slide({
  id: "compile-story",
  kicker: "Compiler",
  title: "Markdown in, Actions out",
  scene: K.inputToOutput({
    label: "triage.md compiles into triage.lock.yml",
    input: { title: "triage.md", src: MD },
    output: { title: "triage.lock.yml", src: LOCK },
    via: "gh aw compile",
    steps: [{ from: "7-9", to: "4-6", label: "prompt", say: "The prompt becomes the agent job." }],
  }),
  notes: "What: … Why: … When: …",
});
```

- `K.slide` registers `CracktroDeck.slide` with a heading, a stage and the scene's hooks.
- Inside your own layout: `const sc = K.scene(cfg); sc.mount(stageEl);` and spread `sc.slide()` (`enter`, `leave`, `onNext`,
  `onPrev`, `steps`, `describe`, `remaining`, `still`) into the object `build` returns. The stage needs a size, e.g.
  `flex: 1; min-height: 0`.
- Lazy loading: a slide may load `kinetic.js` on demand and report a constant step count until then
  (`starter/deck/feature-kinetic.js`).
- Set `language` on `K.code` or `K.beforeToAfter` for [Monarch highlighting](mechanics-styling.md#agentic-source-highlighting),
  e.g. `K.code({ title: "main.py", language: "python", src })`. Alternatively use ANSI SGR escapes
  as in `CracktroDeck.ansi`. Line keys, diffs and anchors compare the stripped text.

## Scene

```js
K.scene({
  label: "Accessible name of the whole explanation",
  panels: { src: K.code({ title: "a.md", src: "…" }), out: K.code({ title: "a.lock.yml", src: [...lines], show: "none" }) },
  layout: "src",                       // first layout; defaults to every panel side by side
  beats: [ { src: { show: "1-3", type: true }, say: "…" }, { layout: ["src", "out"], out: { show: "all" } } ],
});
```

- **State is sticky.** A beat states only what changes; everything carries over except `type`, which applies to one beat.
- Beats resolve up front, so a beat renders identically whether reached by step, seek, back or jump.
- Unknown keys, bad ranges or anchors naming no panel throw an error that names the fix.

### Panels and their beat keys

| Panel | Build | Beat keys |
|---|---|---|
| code | `K.code({ title, src })`; `src` is a string or an array of lines | `src`, `show`, `focus`, `mark`, `type`, `scroll`, `zoom`, `title` |
| text | `K.text({ title, items })`; items are strings | `items`, `show`, `focus`, `mark`, `type`, `scroll`, `title` |
| trace | `K.trace({ title, items })`; items are `{ t, kind, text }` and `kind` is one of `ok`, `info`, `warn`, `err`, `tool`, `agent` | same as text |
| diagram | `K.diagram({ title, nodes: [{ id, label, sub }], edges: [[a, b, label]], direction: "row" \| "column" })` | `show`, `focus`, `lit`, `title` |

Line ranges are 1-based: `"3"`, `"2-5"`, `"1-3,7"`, `[2, 4]`, `"all"` and `"none"`. Diagrams take node-id arrays for `show`, `focus` and `lit`.

### Primitives

| Primitive | Beat | Effect |
|---|---|---|
| Line reveal | `{ show: "1-4" }`, then `{ show: "1-8" }` | New lines slide in, staggered |
| Typing | `{ show: "all", type: true }` | Newly shown lines type in, one after another |
| Focus | `{ focus: "4-6" }`, then `{ focus: null }` | Others dim; the panel scrolls focus into view |
| Mark | `{ mark: "9" }` | Accent bar and tint on changed or important lines |
| Insert, delete, morph | `{ src: newSource }` | Lines diffed by text: kept lines move, removed lines fade out, added lines enter |
| Scroll | `{ scroll: 40 }` or `"auto"` (default) | Smooth scroll to a line, or keep the latest and focused lines in view |
| Zoom | `{ zoom: 1.4 }` | Scales a code panel's text around the focus; `1` resets |
| Diagram reveal | `{ show: ["a", "b"], lit: ["b"] }` | Nodes enter and edges draw; lit nodes glow |
| Link | `links: [{ from: "src:7-9", to: "out:4-6", label }]` | Drawn connectors that stay until a later beat replaces them (`[]` clears) |
| Transfer | `transfer: [{ from: "code:12", to: "run:agent", text: "prompt" }]` | A one-beat ghost or packet that travels between anchors |
| Note | `note: { at: "out:9", text, side: "below" }` | A callout that follows its anchor; `null` clears it |
| Caption | `say: "…"` | Announced on settle (`describe`) and read in the reading view |
| Timing | `timing: { move: 700 }` | Per-beat override of the default durations |

**Anchors**: `"panel"`, `"panel:4"`, `"panel:2-5"`, `"panel:/regex/"` (first matching line) or `"panel:nodeId"`.

### Layouts

`layout` moves and resizes panels (FLIP); dropped panels fade out.

| Layout | Value |
|---|---|
| Single | `"code"` |
| Two columns | `["code", "out"]` |
| Asymmetric | `{ cols: ["code", "out"], sizes: [3, 2] }` |
| Stack in a column | `["code", ["run", "log"]]` or `{ cols: ["code", { stack: ["run", "log"], sizes: [2, 1] }] }` |
| Split, merge, swap | Change the layout between beats: `"a"`, then `["a", "b"]`, then `["b", "a"]`, then `"b"` |

Columns become rows when height exceeds 1.05 × width.

## Choreography presets

Each preset returns a scene config for `K.slide` or `K.scene`; extend its `beats` and `panels` first if needed.

| Preset | Story | Input |
|---|---|---|
| `codeToExecution` | Code runs: stages light up, packets travel, events append | `{ code, stages, edges, steps: [{ lines, stage, event, packet, say }] }` |
| `codeToArchitecture` | Code builds components one by one | `{ code, nodes, edges, steps: [{ lines, node, label, say }] }` |
| `inputToOutput` | A source becomes an artifact; blocks link to what they become | `{ input, output, via, steps: [{ from, to, label, say }] }` |
| `beforeToAfter` | A file morphs into its new version, with changed lines marked | `{ title, before, after, compare }` |
| `codeToExplanation` | Code beside prose, one point at a time | `{ code, points: [{ lines, text, say }] }` |
| `codeToTrace` | Code steps along with an execution trace | `{ code, trace: [{ lines, t, kind, text, say }] }` |

Compose them by appending beats: `const cfg = K.inputToOutput(…); cfg.beats.push({ output: { src: v2 } });`.
Demos in `kinetic/examples/deck/`: progressive YAML, Markdown-to-lock compilation, cross-file walkthrough, agent execution with
runtime events, safe-output request and execution.

Check *Write Boundary* at `kinetic/examples/#kinetic-agent-execution`.
First click or keypress starts continuous Dorian chip music unless muted.
Expect two cues per visit: comment request (short A–E, left), then separate job
(lower D–A, right) on the next slide. No JSON, scan, typing or `201 Created` accents.

## Playback

- `→` plays the next beat; `←` rewinds to the previous beat at 0.45× duration; entering from the next slide lands on the last beat.
- A press mid-transition finishes it immediately (rapid presses never skip or stack); leaving the slide cancels everything.
- API: `sc.go(i)`, `next()`, `prev()`, `seek(i, ms)` (deterministic frame at `ms` in beat `i`), `pause()`, `resume()`, `replay()`,
  `cancel()`, `play({ hold })` (autoplay), `remaining()`.
- Reduced motion (`prefers-reduced-motion`, `?motion=off` or the deck toggle) shows each beat's end state without animation.
- Accessibility: root has `role="group"` and the scene `label`; connectors, ghosts and notes are hidden from assistive technology;
  `describe` announces each beat's `say`; `sc.reading()` feeds the reading view. Text stays real text (search, copy, zoom work).

## Timing ranges

| Motion | Default | Use |
|---|---|---|
| Layout move or resize | 520 ms | 400–700 ms; above 800 ms feels sluggish |
| Enter / exit | 360 / 220 ms | 250–450 / 150–300 ms; exits faster than entries |
| Stagger between lines | 50 ms | 30–80 ms; cap at about 12 lines per stagger |
| Typing per character | 24 ms | 15–40 ms; at most 1.4 s per line, so type short lines only |
| Connector draw | 440 ms | 300–600 ms |
| Transfer | 680 ms | 500–900 ms; one or two per beat |
| Whole beat | — | 0.6–1.8 s; longer beats belong in two beats |

Use `standard`, `enter`, `exit`, `emphasis`, `linear` or `cubic-bezier()` easing.

## Anti-patterns

- Animate changes only. No idle loops or decorative bounce.
- One idea/press. Max one layout change, two links, one transfer.
- Type short lines only. Blocks → `show`.
- Move panels only when relationships change.
- File edit → update same panel's `src`; preserve line identity.
- Max ~18 lines/panel. Focus, scroll or zoom; don't shrink fonts.
- `say` → idea, not code recital.
- Missing primitive/preset → add to `kinetic.js` with test. No per-slide animation code.

## Tests

- `node --test skills/cracktro/kinetic/kinetic.test.mjs`: pure layer (ranges, diff keys, layouts, anchors, routes, resolve, presets).
- `node --test skills/cracktro/kinetic/kinetic.browser.test.mjs`: demo deck in Chrome (stepping, rapid presses, seek determinism,
  back/forward, replay, leaving mid-animation, per-beat animation counts and timing, 390 × 844 reduced-motion viewport).
