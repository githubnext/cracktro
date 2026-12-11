# Kinetic code storytelling

`engine/kinetic.js` (`window.CracktroKinetic`) turns a declarative scene into an animated technical explanation. The scene is made of
**panels** (code, text, trace, diagram) and **beats**; each press advances one beat. You write data, not animation code: the engine
handles timing, line identity, layout moves, connectors, transfers, notes, cleanup, reduced motion and the slide hooks. Research and
the design decisions behind it are in [kinetic/research.md](kinetic/research.md).

Use it when code is the subject and the explanation unfolds: building a file up, mapping source to output, following a call across
files, or synchronising code with runtime events. For one static listing, use a plain code slide. For data, use a chart.

## Load and author

`kinetic.js` ships with the engine (the scaffold copies it beside `runtime.js` once the deck references
`CracktroKinetic` or `kinetic.js`, or with `--with kinetic`). It is opt-in, so add it to `index.html` after `runtime.js`
and before the slide scripts:

```html
<script defer src="./runtime.js"></script>
<script defer src="./kinetic.js"></script>
<script defer src="./deck/compile-story.js"></script>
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

`K.slide` registers `CracktroDeck.slide` with a heading, a stage and the scene's hooks. To place a scene inside your own slide layout,
call `const sc = K.scene(cfg); sc.mount(stageEl);` and spread `sc.slide()` (`enter`, `leave`, `onNext`, `onPrev`, `steps`, `describe`,
`remaining`, `still`) into the object `build` returns. The stage needs a size, for example `flex: 1; min-height: 0`. To avoid loading
`kinetic.js` on every deck, a slide can load it lazily and report a constant step count until then
(`starter/deck/feature-kinetic.js`).

Colour code with ANSI SGR escapes, as with `CracktroDeck.ansi`: `\x1b[36m` for keys and `\x1b[90m` for comments, ending with `\x1b[0m`. Line keys,
diffs and anchors compare the stripped text.

## Scene

```js
K.scene({
  label: "Accessible name of the whole explanation",
  panels: { src: K.code({ title: "a.md", src: "…" }), out: K.code({ title: "a.lock.yml", src: [...lines], show: "none" }) },
  layout: "src",                       // first layout; defaults to every panel side by side
  beats: [ { src: { show: "1-3", type: true }, say: "…" }, { layout: ["src", "out"], out: { show: "all" } } ],
});
```

**State is sticky.** Each beat only states what changes; everything else carries over, except `type`, which applies to one beat. Every beat
resolves up front, so any beat renders identically whether you step, seek, go back or jump there. Authoring mistakes such as unknown keys,
bad ranges or anchors naming no panel throw an error that names the fix.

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

`layout` animates panels between arrangements (FLIP): panels resize and move, and panels that are dropped fade out.

| Layout | Value |
|---|---|
| Single | `"code"` |
| Two columns | `["code", "out"]` |
| Asymmetric | `{ cols: ["code", "out"], sizes: [3, 2] }` |
| Stack in a column | `["code", ["run", "log"]]` or `{ cols: ["code", { stack: ["run", "log"], sizes: [2, 1] }] }` |
| Split, merge, swap | Change the layout between beats: `"a"`, then `["a", "b"]`, then `["b", "a"]`, then `"b"` |

Portrait stages (height over 1.05 × width) turn columns into rows, so the same scene reads on a phone.

## Choreography presets

Each preset returns a scene config, so you can pass it to `K.slide` or `K.scene`, or extend its `beats` and `panels` first.

| Preset | Story | Input |
|---|---|---|
| `codeToExecution` | Code runs: stages light up, packets travel, events append | `{ code, stages, edges, steps: [{ lines, stage, event, packet, say }] }` |
| `codeToArchitecture` | Code builds components one by one | `{ code, nodes, edges, steps: [{ lines, node, label, say }] }` |
| `inputToOutput` | A source becomes an artifact; blocks link to what they become | `{ input, output, via, steps: [{ from, to, label, say }] }` |
| `beforeToAfter` | A file morphs into its new version, with changed lines marked | `{ title, before, after, compare }` |
| `codeToExplanation` | Code beside prose, one point at a time | `{ code, points: [{ lines, text, say }] }` |
| `codeToTrace` | Code steps along with an execution trace | `{ code, trace: [{ lines, t, kind, text, say }] }` |

Compose them by appending beats: `const cfg = K.inputToOutput(…); cfg.beats.push({ output: { src: v2 } });`.
The demos in `kinetic/examples/deck/` cover one each of progressive YAML construction, Markdown-to-lock compilation, a cross-file walkthrough,
agent execution with runtime events, and a safe-output request and execution.

## Playback

The deck drives scenes: `→` plays the next beat, `←` rewinds to the previous beat at 0.45× duration, and entering from the next slide
lands on the last beat. A press during a transition finishes it immediately, so rapid presses never skip ahead or stack animations.
Leaving the slide cancels everything, so nothing leaks between slides. Programmatic control: `sc.go(i)`, `next()`, `prev()`,
`seek(i, ms)` (deterministic frame at time `ms` in beat `i`), `pause()`, `resume()`, `replay()`, `cancel()`, `play({ hold })` (autoplay)
and `remaining()`.

Reduced motion (`prefers-reduced-motion`, `?motion=off` or the deck toggle) shows every beat's end state with no animation. The root has
`role="group"` and the scene `label`. Connectors, ghosts and notes are hidden from assistive technology. `describe` announces
each beat's `say`, and `sc.reading()` gives the code and text for the reading view. Text stays real text, so search, copy and zoom work.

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

Stepping back (`←`, `prev()`) plays at 0.45× these durations. Easing names are `standard`, `enter`, `exit`, `emphasis` and `linear`,
or pass any `cubic-bezier()`.

## Anti-patterns

- **Motion without meaning.** Every movement should answer "what changed?" Do not animate idle panels, loop decorations or bounce for effect.
- **Too much per beat.** Stick to one idea per press. At most one layout change, two links and one transfer per beat.
- **Typing long code.** Typing is for a few short lines being written. Reveal blocks with `show` instead.
- **Moving the reader's eyes without reason.** Keep a panel in place across beats; swap or move panels only when their relationship changes.
- **Duplicate panels.** To show a file changing, change `src` on the same panel; its kept lines keep their identity and move instead of re-entering.
- **Unreadable code.** Show at most about 18 lines per panel on stage. Use focus, scroll or zoom rather than shrinking the font.
- **Captions that repeat the code.** `say` should state the idea, not read the code aloud.
- **Custom animation code.** If a preset or primitive is missing, add it to `kinetic.js` with a test rather than writing per-slide animation.

## Tests

`node --test skills/cracktro/kinetic/kinetic.test.mjs` covers the pure layer (ranges, diff keys, layouts, anchors, routes, resolve and presets).
`node --test skills/cracktro/kinetic/kinetic.browser.test.mjs` runs the demo deck in Chrome. It checks stepping, rapid presses, seek
determinism, back and forward, replay, leaving mid-animation, per-beat animation counts and timing, and a 390 × 844 reduced-motion
viewport.
