# Experience engine

Use `experience` when two things should respond to the same change. For one
entrance, `loop: 600` is still shorter. Start with a readable still, name the
change once, and bind only the parts that explain it. No extra script or clock.

```js
// In build(), with a positioned belt inside el and a visible HTML fallback:
return { el, group: "dark", experience: {
  signals: { load: 900 },
  shader: { host: belt, shader: "flow", bind: { intensity: "--load" } },
  scene3D: { objects: [
    { id: "gate", bind: { "position.y": "--load" }, ambient: "pulse" },
  ] },
} };
```

`load` becomes `--load` everywhere: CSS `var(--load, 1)`, Canvas or HTML
`tick(_, frame)` reading `frame.values["--load"]`, GPU `bind`, ambient
`bind.weight` and score `bind.gain.source`. The applied frame is immutable.
Don't poll CSS, run another timer or feed presentation values back to a model.

## Choose the source

| Inside `experience` | Meaning |
|---|---|
| `signals: { lift: 600, glow: { delay: 400, duration: 300 } }` | Linear 0→1 cues in ms. Optional `bezier`. Holds at 700 ms. |
| `signals: { wave: ".5 + .4 * sin(t)" }, cycleMs: 6283, stillMs: 1571` | Safe [graph expression](animation-graph.md), `t` in seconds. Cycle sets the visit budget, not a rewind. Expressions mixed with cues hold at cue end; don't add a cycle to cues. |
| `sim: { sims: { q: CracktroSim.pipeline(config) } }, signals: { load: { from: "q.stages.0.queued", input: [0, 5] } }` | A finite field of `q`'s accepted `snapshot.state`, clamped and normalized to 0–1. Omit `input` for the raw scalar. Channels use graph float precision; keep exact data in the model. |
| `graph` or `loop` | Native tracks, StepRise, operators or timing instead of shorthand cues, expressions and timing fields. Can still add `from` signals with distinct names. |

Names start with a letter or `_`, then letters, digits, `_` or `-`. Use one
`experience` beside `id` **or** on the built slide. Put `loop`, `graph` and
`ambient` inside it, not alongside it. Keep step, input, `tick` and `still`
hooks on the slide. Reuse a plain object across slides; supply actual host
elements in `build`. No implicit simulation, animation of text or extra music layers.

## Choose the outputs

[Art direction](art-direction.md) can supply the graph and adapter options.
Use `directed.bind` **instead of** another experience or loop; it composes the
same graph sample with the slide's native marks and spatial view.

- **[Ambient](ambient.md):** `ambient: "hover"` sets the default for 3D
  objects and `h`/`s` elements marked `{ id: uid("bot"), ambient: true }`.
  Or use the full layer. Override a part with
  `ambient: { type: "vibrate", bind: { weight: "--load" } }`. Holds keep
  breathing; Q and export neutralize poses. Never move a measured mark.
- **[Shaders](shaders.md) and [3D](cracktro3d.md):** `shader: "flow"` or
  a native effect; `scene3D` takes a native scene. Each defaults to the
  slide; use distinct `host` elements for both. For a moving field without
  other timing, set `cycleMs: 4000`; otherwise shader time stays at zero.
  Retain labels, controls and fallback art outside the canvases.
- **[Sound](soundtrack.md):** keep the running deck tune. For example,
  add `soundtrack: { motor: { instrument: "drone", notes: [45],
  bind: { gain: { source: "--load", range: [0, .025] } } } }` locally.
  Omit for no local layers; `false` silences the whole score on that slide.
  Keep the score available on the ordinary URL, starting on the first
  interaction unless the viewer has muted it.
  `sound: false` disables the speaker. [Migrating band music](experience/upgrade.md#optional-scores)?
  Use `musicFallback: true` to keep its mute preference and unscored transitions.
  Voice, skin, capture and presenter rules still apply.
- **[Simulation](simulator.md):** `sim` takes the existing
  [attach options](simulator-slides.md), including `ready`, `autostart`
  and `sync`. Use reviewed model files only. Until all observed fields have
  a frame, show a pending state, not zero. Invalid fields fail the sample.
  Simulation-only signals keep updating at narrative time zero, even with
  motion off. Returning from a tour detour preserves the slide's steps but
  starts fresh simulation workers; wire controls in `ready`, not `enter`.
  For comparisons use `sync: true` with compatible models.

**Run [One gate](experience/examples/deck.js)** from the repository root:
`node skills/cracktro/serve.mjs --dir skills/cracktro/experience/examples --serve skills/cracktro`.
Send six parcels: one packs, five wait. The motor follows the load;
revisit to reset the queue without restarting the tune.
For existing decks see [migration](experience/upgrade.md).

## Why this shape

[Vega signals](https://vega.github.io/vega/docs/signals/) show how one value
can drive several marks. Cracktro publishes only sampled numbers, not event
code. [Remotion sequences](https://www.remotion.dev/docs/sequence) share
timing across media; here narrative time can hold while idle poses and the
musical grid continue. [A-Frame mixins](https://aframe.io/docs/1.7.0/core/mixins.html)
inspire reusable declarations, but competing clocks and hosts are errors,
not last-writer wins. [Web Audio guidance](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)
informs explicit activation. No dependency on these projects.
